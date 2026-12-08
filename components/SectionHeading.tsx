import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";

type Props = {
  label: string;
  title: string;
  actionHref?: string;
  actionLabel?: string;
  description?: string;
  onSurface?: boolean;
};

export function SectionHeading({
  label,
  title,
  actionHref,
  actionLabel,
  description,
  onSurface = false,
}: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="label">{label}</p>
        <h2 className="mt-2 max-w-2xl font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold leading-[1.05] tracking-tighter text-balance">
          {title}
        </h2>
        {description && (
          <p
            className={`mt-2.5 max-w-2xl text-sm leading-6 ${
              onSurface ? "text-ink" : "text-ink-2"
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-pill px-4 text-xs font-semibold transition duration-200 ease-spring ${
            onSurface
              ? "bg-bg text-ink hover:bg-ink-3"
              : "bg-surface text-ink hover:bg-ink-3"
          }`}
        >
          {actionLabel}
          <ArrowRightIcon size={15} />
        </Link>
      )}
    </div>
  );
}
