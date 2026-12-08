import type { MediaNodeDTO } from "@/lib/types";

type Props = {
  node: MediaNodeDTO;
  index: number;
  total: number;
  onSelect: (index: number) => void;
};

export function AtlasStep({ node, index, total, onSelect }: Props) {
  return (
    <div>
      <div className="flex gap-1.5" role="tablist" aria-label="Route steps">
        {Array.from({ length: total }, (_, dotIndex) => (
          <button
            key={dotIndex}
            type="button"
            role="tab"
            aria-selected={dotIndex === index}
            aria-label={`Go to step ${dotIndex + 1}`}
            onClick={() => onSelect(dotIndex)}
            className="group flex-1 py-2"
          >
            <span
              className={`block h-1 w-full rounded-full transition-colors duration-300 ${
                dotIndex === index
                  ? "bg-ink"
                  : dotIndex < index
                    ? "bg-ink/40"
                    : "bg-ink-3 group-hover:bg-ink-2"
              }`}
            />
          </button>
        ))}
      </div>

      <figure
        key={node.id}
        className="relative mt-1 overflow-hidden rounded-panel border border-ink-3 bg-ink animate-fade-in"
      >
        <img
          src={node.imageUrl}
          alt={node.caption}
          width={1200}
          height={800}
          className="aspect-[3/2] w-full object-cover"
        />
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 pt-16 text-white sm:p-6 sm:pt-20">
          <p className="max-w-2xl text-sm leading-6 sm:text-base sm:leading-7">
            {node.caption}
          </p>
          <span className="mt-2.5 inline-flex rounded-pill bg-white/15 px-2.5 py-1 text-[11px] font-semibold tabular-nums backdrop-blur">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
