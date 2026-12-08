import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";

type Props = {
  title: string;
  body: string;
  actionHref?: string;
  actionLabel?: string;
  eyebrow?: string;
};

export function EmptyState({ title, body, actionHref, actionLabel, eyebrow }: Props) {
  return (
    <div className="relative overflow-hidden rounded-panel border border-ink-3 bg-surface-2 px-6 py-14 text-center sm:py-16">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-dashed border-ink-3">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ink-2" />
      </div>
      <p className="mt-5 text-2xs font-semibold uppercase tracking-label text-ink-2">
        {eyebrow ?? "Nothing here yet"}
      </p>
      <h2 className="mx-auto mt-2 max-w-xl font-display text-2xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-2">{body}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn-secondary mt-6">
          {actionLabel}
          <ArrowRightIcon size={15} />
        </Link>
      )}
    </div>
  );
}
