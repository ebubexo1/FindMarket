"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MicIcon, XIcon } from "@/components/Icons";

type Props = {
  open: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
};

type SpeechAlternative = { transcript: string };
type SpeechResult = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechAlternative | undefined;
};
type SpeechResults = {
  length: number;
  [index: number]: SpeechResult | undefined;
};
type SpeechResultEvent = {
  resultIndex: number;
  results: SpeechResults;
};
type SpeechErrorEvent = { error: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const LANGUAGES = [
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-US", label: "English" },
  { value: "yo-NG", label: "Yorùbá" },
  { value: "ig-NG", label: "Igbo" },
  { value: "ha-NG", label: "Hausa" },
  { value: "pcm-NG", label: "Nigerian Pidgin" },
];

function recognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

function errorMessage(code: string): string | null {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser settings, then try again.";
    case "no-speech":
      return "We didn’t hear anything. Tap the mic and speak a little closer.";
    case "audio-capture":
      return "No microphone was found on this device.";
    case "network":
      return "Voice recognition needs a connection. Check your network, or type below.";
    case "language-not-supported":
      return "That language is not installed for voice on this device. Try English (Nigeria).";
    case "aborted":
      return null;
    default:
      return "Voice recognition stopped. Try again, or type below.";
  }
}

export function VoiceSearch({ open, onClose, onSearch }: Props) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [status, setStatus] = useState<"idle" | "listening" | "error">("idle");
  const [language, setLanguage] = useState("en-NG");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    setSupported(Boolean(recognitionCtor()));
  }, []);

  useEffect(() => {
    if (!open) return;

    setTranscript("");
    setInterim("");
    setMessage(null);
    setStatus("idle");

    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setStatus("idle");
    setInterim("");
  }, [open]);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    [],
  );

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setStatus("idle");
    setInterim("");
  }, []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setSupported(false);
      setMessage(
        "Voice search is not available in this browser. Type your search below instead.",
      );
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new Ctor();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setStatus("listening");
      setMessage(null);
      setInterim("");
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (!result) continue;
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += ` ${text}`;
        else interimText += ` ${text}`;
      }

      if (finalText.trim()) {
        setTranscript((previous) => `${previous} ${finalText}`.trim());
        setInterim("");
      } else {
        setInterim(interimText.trim());
      }
    };

    recognition.onerror = (event) => {
      const nextMessage = errorMessage(event.error);
      if (!nextMessage) return;
      setStatus("error");
      setMessage(nextMessage);
      setInterim("");
    };

    recognition.onend = () => {
      setStatus((current) => (current === "listening" ? "idle" : current));
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setStatus("error");
      setMessage("Voice search could not start. Try again, or type below.");
    }
  }, [language]);

  function changeLanguage(next: string) {
    setLanguage(next);
    if (status === "listening") {
      recognitionRef.current?.abort();
      setStatus("idle");
      setInterim("");
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = transcript.trim();
    if (!value) return;
    onSearchRef.current(value);
  }

  if (!open) return null;

  const listening = status === "listening";

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-invert/50 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-title"
        aria-describedby="voice-desc"
        className="relative z-10 max-h-[92vh] w-full max-w-xl animate-rise-in overflow-y-auto rounded-t-panel border border-ink-3 bg-surface-2 p-5 shadow-float sm:rounded-panel sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label">Voice search</p>
            <h2
              id="voice-title"
              className="mt-1 font-display text-2xl font-semibold tracking-tight"
            >
              Speak what you need.
            </h2>
            <p id="voice-desc" className="mt-1 text-sm leading-6 text-ink-2">
              Say the item, shop or market. You don’t need to spell it — we’ll
              match the local name and check the web if the market is empty.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close voice search"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink-2 transition hover:text-ink"
          >
            <XIcon size={18} />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 rounded-card bg-surface px-4 py-2.5">
          <label htmlFor="voice-language" className="text-xs font-semibold text-ink-2">
            Language
          </label>
          <select
            id="voice-language"
            value={language}
            onChange={(event) => changeLanguage(event.target.value)}
            className="min-h-9 rounded-pill bg-transparent px-2 text-sm font-semibold text-ink outline-none"
          >
            {LANGUAGES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6 flex flex-col items-center text-center">
          <div className="relative">
            {listening && (
              <span
                className="voice-pulse pointer-events-none absolute inset-0 rounded-full"
                aria-hidden="true"
              />
            )}
            <button
              type="button"
              onClick={listening ? stop : start}
              disabled={supported === false}
              aria-label={listening ? "Stop listening" : "Start voice search"}
              className="relative grid h-24 w-24 place-items-center rounded-full bg-ink text-bg transition duration-300 ease-spring hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MicIcon size={36} />
            </button>
          </div>

          <div className="mt-4 flex min-h-7 items-center justify-center" aria-live="polite">
            {listening ? (
              <span className="flex items-end gap-1" aria-label="Listening">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className="voice-bar h-4 w-1 origin-bottom rounded-full bg-ink"
                    style={{ animationDelay: `${bar * 0.12}s` }}
                  />
                ))}
              </span>
            ) : (
              <p className="text-xs text-ink-2">
                {supported === false
                  ? "Voice is not available here — type below."
                  : "Tap the mic, then speak."}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={submit} className="mt-5">
          <label htmlFor="voice-transcript" className="label">
            Your words
          </label>
          <textarea
            id="voice-transcript"
            rows={2}
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder="Speak, or type here if the mic is not available"
            className="input mt-1.5 min-h-[84px] resize-none py-3"
          />
          {interim && (
            <p className="mt-1 text-xs text-ink-2" aria-live="polite">
              Hearing: {interim}
            </p>
          )}
          {message && (
            <p role="alert" className="mt-2 text-sm font-semibold text-warn">
              {message}
            </p>
          )}

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={!transcript.trim()}
              className="btn-primary flex-1"
            >
              Search the market
            </button>
            <button
              type="button"
              onClick={() => {
                setTranscript("");
                setInterim("");
                setMessage(null);
              }}
              className="btn-secondary"
            >
              Clear
            </button>
          </div>
        </form>

        <p className="mt-4 text-center text-2xs leading-5 text-ink-2">
          Voice recognition runs in your browser. If it mishears you, edit the
          words above before searching.
        </p>
      </div>
    </div>
  );
}
