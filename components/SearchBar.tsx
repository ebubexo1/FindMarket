"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ArrowRightIcon, MicIcon, SearchIcon } from "@/components/Icons";
import { VoiceSearch } from "@/components/VoiceSearch";

type Props = {
  initialQuery?: string;
  market?: string;
  compact?: boolean;
};

export function SearchBar({ initialQuery = "", market, compact = false }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [voiceOpen, setVoiceOpen] = useState(false);

  function go(nextQuery: string) {
    const params = new URLSearchParams();
    const trimmed = nextQuery.trim();
    if (trimmed) params.set("q", trimmed);
    if (market) params.set("market", market);
    router.push(params.size > 0 ? `/search?${params.toString()}` : "/search");
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(query);
  }

  return (
    <>
      <form role="search" onSubmit={submit} className="w-full">
        <div
          className={`flex items-center rounded-pill border border-ink-3 bg-surface-2 p-1.5 shadow-card transition duration-200 ease-spring focus-within:border-ink/30 focus-within:ring-4 focus-within:ring-accent/15 ${
            compact ? "" : "sm:p-2"
          }`}
        >
          <SearchIcon
            size={20}
            className="ml-3 shrink-0 text-ink-2"
          />
          <label htmlFor={inputId} className="sr-only">
            Search products, shops and sections
          </label>
          <input
            id={inputId}
            name="q"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Phones, fabric, spices, a shop…"
            autoComplete="off"
            enterKeyHint="search"
            aria-describedby={`${inputId}-hint`}
            className={`min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-ink-2 ${
              compact ? "h-11" : "h-11 sm:h-12"
            }`}
          />
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            aria-label="Search by voice"
            title="Search by voice"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition duration-200 ease-spring hover:bg-surface hover:text-ink"
          >
            <MicIcon size={19} />
          </button>
          <button
            type="submit"
            className={`btn-primary shrink-0 gap-1.5 px-4 text-sm sm:px-5 ${
              compact ? "h-11 min-h-11" : "h-11 min-h-11 sm:h-12 sm:min-h-12"
            }`}
          >
            <span className="hidden sm:inline">Search</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>
        <p id={`${inputId}-hint`} className="mt-2.5 px-2 text-xs leading-5 text-ink-2">
          Every price was confirmed by a merchant within the last seven days. Not
          sure of the spelling? Type it how it sounds or tap the mic.
        </p>
      </form>

      <VoiceSearch
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onSearch={(spoken) => {
          setQuery(spoken);
          setVoiceOpen(false);
          go(spoken);
        }}
      />
    </>
  );
}
