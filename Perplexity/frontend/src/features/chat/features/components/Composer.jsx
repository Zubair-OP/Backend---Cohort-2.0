import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ArrowUpIcon, MicrophoneIcon, StopIcon } from "@heroicons/react/24/solid";
import { useVoiceRecorder } from "../hook/useVoiceRecorder.js";

const VOICE_MESSAGES = {
  "permission-denied": "Microphone access is blocked. Allow it in your browser and try again.",
  "not-supported": "Voice input isn't supported in this browser.",
  "transcription-failed": "Couldn't transcribe that. Please try again.",
  "mic-error": "Couldn't access the microphone.",
};

const RecordingBars = () => (
  <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <span
        key={i}
        className="block h-full w-[3px] origin-center rounded-full bg-current animate-wave"
        style={{ animationDelay: `${i * 0.12}s` }}
      />
    ))}
  </span>
);

const Composer = forwardRef(function Composer(
  { onSend, onStop, isStreaming, variant = "dock", placeholder = "Ask a follow-up", autoFocus = false },
  ref
) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef(null);
  const isHero = variant === "hero";
  const maxHeight = isHero ? 240 : 200;

  useImperativeHandle(ref, () => ({
    focus: () => textareaRef.current?.focus(),
    setValue: (value) => {
      setMessage(value);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
  }));

  const handleTranscript = useCallback((text) => {
    if (!text) return;
    setMessage((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
    textareaRef.current?.focus();
  }, []);

  const { recording, transcribing, error, toggle } = useVoiceRecorder({ onTranscript: handleTranscript });

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, maxHeight)}px`;
  }, [message, maxHeight]);

  const submit = () => {
    const trimmed = message.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setMessage("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  const canSend = message.trim().length > 0 && !isStreaming;
  const status = error ? VOICE_MESSAGES[error] : transcribing ? "Transcribing…" : recording ? "Listening… tap the mic to finish" : null;

  return (
    <div className="w-full">
      <div
        className={`group relative rounded-[22px] border bg-raised transition-[border-color,box-shadow] duration-300 ${
          recording ? "border-danger/40" : "border-line-strong focus-within:border-amber/45"
        } focus-within:shadow-[0_0_0_4px_rgba(233,173,91,0.08),0_20px_50px_rgba(0,0,0,0.35)] shadow-[0_12px_40px_rgba(0,0,0,0.3)]`}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          autoFocus={autoFocus}
          className={`scroll-area block w-full resize-none bg-transparent text-ink placeholder:text-ink-muted outline-none focus-visible:outline-none ${
            isHero ? "min-h-[76px] px-5 pt-[18px] pb-2 text-[17px] leading-7" : "min-h-[52px] px-4 pt-[15px] pb-1 text-[15px] leading-6"
          }`}
          aria-label="Ask a question"
        />

        <div className={`flex items-center justify-between ${isHero ? "px-3 pb-3" : "px-2.5 pb-2.5"}`}>
          <p className={`pl-2 text-xs ${error ? "text-danger" : "text-ink-muted"}`} role={error ? "alert" : "status"}>
            {status ?? (isHero ? "Searches the web when it helps" : "")}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggle}
              disabled={transcribing}
              className={`press grid place-items-center w-9 h-9 rounded-full ${
                recording
                  ? "bg-danger-wash text-danger"
                  : "text-ink-muted hover:bg-hover hover:text-ink disabled:opacity-50"
              }`}
              aria-label={recording ? "Stop recording" : "Voice input"}
              title={recording ? "Stop recording" : "Voice input"}
            >
              {recording ? (
                <RecordingBars />
              ) : transcribing ? (
                <span className="w-4 h-4 rounded-full border-2 border-amber/30 border-t-amber animate-spin" />
              ) : (
                <MicrophoneIcon className="w-[18px] h-[18px]" />
              )}
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="press grid place-items-center w-9 h-9 rounded-full bg-ink text-canvas hover:bg-white"
                aria-label="Stop generating"
                title="Stop generating"
              >
                <StopIcon className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!canSend}
                className="press grid place-items-center w-9 h-9 rounded-full bg-amber text-[#1a1206] hover:bg-amber-bright disabled:bg-hover disabled:text-ink-faint"
                aria-label="Send"
                title="Send (Enter)"
              >
                <ArrowUpIcon className="w-4 h-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default Composer;
