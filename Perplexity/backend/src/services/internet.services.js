import { tavily as Tavily } from "@tavily/core";

let tavilyClient = null;

export function isInternetSearchAvailable() {
  return Boolean(process.env.TAVILY_API_KEY?.trim());
}

function getTavilyClient() {
  const apiKey = process.env.TAVILY_API_KEY?.trim();

  if (!apiKey) {
    const error = new Error("Missing TAVILY_API_KEY in environment.");
    error.status = 500;
    throw error;
  }

  tavilyClient ??= Tavily({ apiKey });
  return tavilyClient;
}

/**
 * Runs a web search and returns structured results:
 * [{ title, url, content }]
 */
export async function internetSearch({ query }) {
  const response = await getTavilyClient().search(query, { maxResults: 5 });

  return (response.results ?? []).map((r) => ({
    title: r.title,
    url: r.url,
    content: r.content,
  }));
}

/** Formats search results as plain text for the model's context. */
export function formatSearchResults(results) {
  if (!results.length) return "No results found.";

  return results
    .map((r, i) => `[${i + 1}] Title: ${r.title}\nURL: ${r.url}\nContent: ${r.content}`)
    .join("\n\n");
}
