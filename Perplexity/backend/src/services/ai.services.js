import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage, SystemMessage, AIMessage, ToolMessage, tool } from "langchain";
import * as z from "zod";
import {
  internetSearch,
  formatSearchResults,
  isInternetSearchAvailable,
} from "./internet.services.js";

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY?.trim();
const GROQ_API_KEY = process.env.GROQ_API_KEY?.trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.1-flash-lite";
const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL?.trim() || "openai/gpt-oss-120b";

// Keep only recent messages so long conversations stay under the token limit.
const MAX_HISTORY_MESSAGES = 12;

// How many times the model may search before it must answer.
const MAX_SEARCH_ROUNDS = 2;

// Same-model retries for temporary failures (overloaded, network), with backoff.
const RETRIES_PER_MODEL = 2;
const RETRY_DELAYS_MS = [1200, 3000];

const THINK_OPEN = "<think>";
const THINK_CLOSE = "</think>";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── Errors ──────────────────────────────────────────────────────────────────

const FRIENDLY_MESSAGES = {
  quota: "The AI service has reached its usage limit for now. Please try again in a little while.",
  overloaded: "The AI service is very busy right now. Please try again in a moment.",
  network: "Couldn't reach the AI service. Please try again in a moment.",
  config: "The AI service isn't configured correctly.",
  unknown: "Something went wrong while generating the answer. Please try again.",
};

/**
 * Sorts provider errors into a few kinds:
 *   quota      — rate limit / daily quota (429, RESOURCE_EXHAUSTED)
 *   overloaded — provider busy or failing (500, 502, 503, 504)
 *   network    — connection problems or timeouts
 *   config     — bad key, missing model, invalid request
 */
export function classifyAiError(error) {
  const status = Number(error?.status ?? error?.response?.status ?? error?.statusCode) || 0;
  const message = String(error?.message ?? "");

  if (status === 429 || /\b429\b|quota|rate.?limit|resource.?exhausted|too many requests/i.test(message)) {
    return "quota";
  }
  if ([500, 502, 503, 504].includes(status) || /\b(500|502|503|504)\b|overloaded|unavailable|internal error|high demand/i.test(message)) {
    return "overloaded";
  }
  if (/fetch failed|network|socket|ECONN|ETIMEDOUT|EAI_AGAIN|timed? ?out|terminated|reading from the stream/i.test(message)) {
    return "network";
  }
  if ([400, 401, 403, 404].includes(status) || /\b(400|401|403|404)\b|api key|not found|permission|invalid/i.test(message)) {
    return "config";
  }
  return "unknown";
}

export class AiServiceError extends Error {
  constructor(kind, cause) {
    super(FRIENDLY_MESSAGES[kind] ?? FRIENDLY_MESSAGES.unknown);
    this.kind = kind;
    this.status = kind === "quota" ? 429 : 502;
    this.cause = cause;
  }
}

// ── Models ──────────────────────────────────────────────────────────────────

const searchTool = tool(
  async ({ query }) => formatSearchResults(await internetSearch({ query })),
  {
    name: "internet_search",
    description: "Search the internet for up-to-date information.",
    schema: z.object({
      query: z.string().describe("The search query to find relevant information."),
    }),
  }
);

function createModel({ provider, model }) {
  // SDK-level retries are off: retries are handled here so the UI can show them.
  if (provider === "groq") {
    return new ChatGroq({ apiKey: GROQ_API_KEY, model, temperature: 0.6, maxRetries: 0 });
  }
  return new ChatGoogleGenerativeAI({ apiKey: GOOGLE_API_KEY, model, temperature: 0.6, maxRetries: 0 });
}

/**
 * Ordered list of models to try: the main Gemini model, a lighter Gemini
 * model (separate quota), then Groq (a different provider entirely).
 */
const MODEL_CHAIN = [
  GOOGLE_API_KEY && { provider: "google", model: GEMINI_MODEL },
  GOOGLE_API_KEY && GEMINI_FALLBACK_MODEL !== GEMINI_MODEL && { provider: "google", model: GEMINI_FALLBACK_MODEL },
  GROQ_API_KEY && { provider: "groq", model: GROQ_CHAT_MODEL },
]
  .filter(Boolean)
  .map((entry) => {
    const base = createModel(entry);
    return {
      ...entry,
      label: `${entry.provider}:${entry.model}`,
      plain: base,
      withTools: isInternetSearchAvailable() ? base.bindTools([searchTool]) : base,
    };
  });

function ensureModels() {
  if (!MODEL_CHAIN.length) {
    throw new AiServiceError("config", new Error("Set GOOGLE_API_KEY or GROQ_API_KEY in the environment."));
  }
}

/**
 * Runs `attempt(entry)` against the model chain, starting at `startIndex`.
 * Temporary failures retry the same model with backoff; quota and config
 * failures move straight to the next model. `onRetry` is told before each
 * new try so the user can see what is happening.
 *
 * Resolves with { result, index } — the index of the model that succeeded.
 */
async function runWithFallback(attempt, { startIndex = 0, onRetry, signal, label = "AI request" } = {}) {
  ensureModels();
  let lastKind = "unknown";
  let lastError = null;
  let tries = 0;

  for (let index = startIndex; index < MODEL_CHAIN.length; index++) {
    const entry = MODEL_CHAIN[index];

    for (let retry = 0; retry <= RETRIES_PER_MODEL; retry++) {
      if (signal?.aborted) throw lastError ?? new Error("aborted");
      tries++;

      try {
        return { result: await attempt(entry), index };
      } catch (error) {
        if (error?.name === "AbortError" || signal?.aborted) throw error;

        lastError = error;
        lastKind = classifyAiError(error);
        console.warn(`${label} failed on ${entry.label} (${lastKind}):`, error?.message?.slice(0, 300));

        const transient = lastKind === "overloaded" || lastKind === "network" || lastKind === "unknown";
        const canRetrySame = transient && retry < RETRIES_PER_MODEL;
        const hasNext = index < MODEL_CHAIN.length - 1;
        if (!canRetrySame && !hasNext) break;

        await onRetry?.({
          attempt: tries + 1,
          reason: lastKind,
          switching: !canRetrySame,
        });

        if (canRetrySame) {
          await sleep(RETRY_DELAYS_MS[retry] ?? 3000);
          continue;
        }
        break; // move on to the next model
      }
    }
  }

  throw new AiServiceError(lastKind, lastError);
}

const MESSAGE_TYPES = { user: HumanMessage, ai: AIMessage };

function buildChatContext(messages) {
  return messages.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => {
    const MessageType = MESSAGE_TYPES[role] ?? SystemMessage;
    return new MessageType(content);
  });
}

function buildSystemPrompt() {
  const searchNote = isInternetSearchAvailable()
    ? "Use the internet_search tool when up-to-date information is necessary."
    : "Internet search is unavailable, answer from your built-in knowledge only.";

  return new SystemMessage(
    `Today is ${new Date().toDateString()}. You are a helpful assistant. ` +
      "Give accurate and concise answers with reasoning. " +
      "For acronym questions, give the full form first, then one short explanation. " +
      "Format answers in clean Markdown (short paragraphs, lists, tables or code blocks where useful). " +
      "When you use search results, cite them inline as [1], [2] matching the result numbers. " +
      searchNote
  );
}

// Executes the model's search tool calls, appends results to the context and
// collects unique sources (numbered across all calls) for the UI.
async function runToolCalls(toolCalls, appendToContext, sources = []) {
  for (const call of toolCalls) {
    if (call.name !== "internet_search") continue;

    let output;
    try {
      const results = await internetSearch({ query: call.args.query });
      const numbered = [];

      for (const result of results) {
        let index = sources.findIndex((s) => s.url === result.url);
        if (index === -1) {
          sources.push({ title: result.title, url: result.url });
          index = sources.length - 1;
        }
        numbered.push(`[${index + 1}] Title: ${result.title}\nURL: ${result.url}\nContent: ${result.content}`);
      }

      output = numbered.join("\n\n") || "No results found.";
    } catch (error) {
      output = `Internet search failed: ${error.message}`;
    }

    appendToContext(new ToolMessage({ tool_call_id: call.id, content: output }));
  }

  return sources;
}

function extractText(result) {
  const content = result?.content;

  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part?.type && part.type !== "text") return ""; // skip thinking/tool parts
        return part?.text ?? "";
      })
      .join("");
  }

  return "";
}

function stripThinkingTags(text) {
  return text ? text.replace(/<think>[\s\S]*?<\/think>/g, "").trim() : "";
}

// Reasoning models emit <think>...</think> around their chain-of-thought.
// Tags can split across stream chunks, so filtering runs on a rolling buffer.
class ThinkingFilter {
  #buffer = "";
  #insideThink = false;

  get isThinking() {
    return this.#insideThink;
  }

  push(chunk) {
    if (!chunk) return "";

    this.#buffer += chunk;
    let emitable = "";

    while (this.#buffer) {
      if (!this.#insideThink) {
        const start = this.#buffer.indexOf(THINK_OPEN);

        if (start === -1) {
          const safeEnd = this.#safeLength(this.#buffer);
          emitable += this.#buffer.slice(0, safeEnd);
          this.#buffer = this.#buffer.slice(safeEnd);
          break;
        }

        emitable += this.#buffer.slice(0, start);
        this.#buffer = this.#buffer.slice(start + THINK_OPEN.length);
        this.#insideThink = true;
      } else {
        const end = this.#buffer.indexOf(THINK_CLOSE);
        if (end === -1) break;

        this.#buffer = this.#buffer.slice(end + THINK_CLOSE.length);
        this.#insideThink = false;
      }
    }

    return emitable;
  }

  flush() {
    // Text still inside a think block when the stream ends is reasoning, not content.
    const rest = this.#insideThink ? "" : this.#buffer;
    this.#buffer = "";
    return rest;
  }

  // Hold back a trailing partial "<think" until we know it is not a tag opening.
  #safeLength(text) {
    for (let keep = Math.min(THINK_OPEN.length - 1, text.length); keep > 0; keep--) {
      if (THINK_OPEN.startsWith(text.slice(-keep))) return text.length - keep;
    }
    return text.length;
  }
}

// Other providers can't read Gemini's raw function-call parts: rebuild the
// tool-call message in a portable form for them.
function contextFor(entry, context) {
  if (entry.provider === "google") return context;
  return context.map((message) =>
    message?.tool_calls?.length && !(message instanceof ToolMessage)
      ? new AIMessage({ content: extractText(message), tool_calls: message.tool_calls })
      : message
  );
}

export async function generateResponse(messages) {
  const sources = [];
  const context = [buildSystemPrompt(), ...buildChatContext(messages)];

  const { result: first, index } = await runWithFallback(
    (entry) => entry.withTools.invoke(contextFor(entry, context)),
    { label: "generateResponse" }
  );

  let result = first;
  if (first.tool_calls?.length) {
    context.push(first);
    await runToolCalls(first.tool_calls, (message) => context.push(message), sources);
    ({ result } = await runWithFallback(
      (entry) => entry.withTools.invoke(contextFor(entry, context)),
      { startIndex: index, label: "generateResponse" }
    ));
  }

  return { text: stripThinkingTags(extractText(result)), sources };
}

/**
 * Streams a reply token by token, with retries and model fallback.
 *
 * Callbacks: onToken(text), onThinking(), onSearch(queries), onSources(list),
 * onRetry({ attempt, reason, switching, resetTo }) — `resetTo` is the answer
 * length to rewind to when a try failed after it had already streamed text.
 *
 * Returns { text, sources, aborted }. When `signal` aborts (client left),
 * the partial text generated so far is returned instead of throwing.
 */
export async function streamResponse(messages, { onToken, onThinking, onSearch, onSources, onRetry, signal } = {}) {
  let fullText = "";
  const sources = [];
  let thinkingNotified = false;

  // `final`: the model must answer now. Gemini keeps its tools bound (it needs
  // them to read earlier tool calls); other providers get the plain model.
  const streamRound = async (entry, context, final = false) => {
    const roundStart = fullText.length;
    const filter = new ThinkingFilter();

    const emit = async (text) => {
      if (!text || signal?.aborted) return;
      fullText += text;
      await onToken?.(text);
    };

    try {
      // The signal is not passed to the SDK: aborting its fetch raises an
      // uncatchable rejection inside @google/generative-ai. Breaking out of
      // the loop stops reading instead.
      const model = final && entry.provider !== "google" ? entry.plain : entry.withTools;
      const stream = await model.stream(contextFor(entry, context));
      let aggregate = null;

      for await (const chunk of stream) {
        if (signal?.aborted) break;
        aggregate = aggregate ? aggregate.concat(chunk) : chunk;

        await emit(filter.push(extractText(chunk)));

        if (!thinkingNotified && filter.isThinking) {
          thinkingNotified = true;
          onThinking?.();
        }
      }

      await emit(filter.flush());
      return aggregate;
    } catch (error) {
      // Drop this try's partial text so a retry starts clean.
      error.resetTo = roundStart;
      fullText = fullText.slice(0, roundStart);
      throw error;
    }
  };

  const retryNotice = (info) => onRetry?.({ ...info, resetTo: fullText.length });

  try {
    const context = [buildSystemPrompt(), ...buildChatContext(messages)];

    let { result: round, index } = await runWithFallback(
      (entry) => streamRound(entry, context),
      { onRetry: retryNotice, signal, label: "streamResponse" }
    );

    for (let searchRound = 1; searchRound <= MAX_SEARCH_ROUNDS && !signal?.aborted; searchRound++) {
      const toolCalls = round?.tool_calls?.filter((call) => call.name) ?? [];
      if (!toolCalls.length) break;

      onSearch?.(toolCalls.map((call) => call.args?.query).filter(Boolean));
      // Push the model's own message back: Gemini requires the original
      // thought signatures on its function-call parts in the next request.
      context.push(round);
      await runToolCalls(toolCalls, (message) => context.push(message), sources);
      if (sources.length) onSources?.(sources);

      // Continue with the model that worked; the last round must answer.
      const final = searchRound === MAX_SEARCH_ROUNDS;
      ({ result: round, index } = await runWithFallback((entry) => streamRound(entry, context, final), {
        startIndex: index,
        onRetry: retryNotice,
        signal,
        label: "streamResponse (answer)",
      }));
    }

    return { text: stripThinkingTags(fullText), sources, aborted: Boolean(signal?.aborted) };
  } catch (error) {
    if (signal?.aborted) {
      return { text: stripThinkingTags(fullText), sources, aborted: true };
    }
    throw error instanceof AiServiceError ? error : new AiServiceError(classifyAiError(error), error);
  }
}

export async function generateChatTitle(message) {
  // Titles are a nice-to-have: try once per model, no waiting between tries.
  for (const entry of MODEL_CHAIN) {
    try {
      const response = await entry.plain.invoke([
        new SystemMessage(
          "Generate a short 2-4 word title for this conversation. " +
            "Return ONLY the title text - no quotes, no punctuation, no explanation, no XML tags."
        ),
        new HumanMessage(`First message: "${message}"`),
      ]);
      const title = stripThinkingTags(extractText(response));
      if (title) return title;
    } catch (error) {
      if (classifyAiError(error) === "config") continue;
      if (classifyAiError(error) !== "quota") return null;
    }
  }
  return null;
}
