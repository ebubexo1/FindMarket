type Props = {
  updatedAt: string;
  freshnessDays?: number;
  size?: number;
  showDays?: boolean;
  className?: string;
};

function toneFor(daysLeft: number): string {
  if (daysLeft <= 0) return "text-ink-2";
  if (daysLeft <= 2) return "text-warn";
  return "text-fresh";
}

/**
 * The seven-day freshness clock. This is the one element the product is
 * remembered by: a small ring that drains as a price ages, always paired with
 * a text label so the meaning never depends on colour.
 */
export function FreshnessRing({
  updatedAt,
  freshnessDays = 7,
  size = 22,
  showDays = false,
  className = "",
}: Props) {
  const updated = new Date(updatedAt).getTime();
  if (!Number.isFinite(updated)) return null;

  const windowMs = freshnessDays * 24 * 60 * 60 * 1000;
  const remaining = Math.max(0, updated + windowMs - Date.now());
  const daysLeft = Math.ceil(remaining / (24 * 60 * 60 * 1000));
  const fraction = Math.min(1, Math.max(0, remaining / windowMs));

  const stroke = size <= 20 ? 2 : 2.4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - fraction);
  const tone = toneFor(daysLeft);

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${tone} ${className}`}
      role="img"
      aria-label={`${daysLeft} of ${freshnessDays} days of freshness left`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.18}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="transition-[stroke-dashoffset] duration-700 ease-spring"
        />
      </svg>
      {showDays && (
        <span className="text-2xs font-semibold tabular-nums tracking-tight text-current">
          {daysLeft === 0 ? "Expired" : `${daysLeft}d`}
        </span>
      )}
    </span>
  );
}
