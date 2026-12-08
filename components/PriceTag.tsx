export function PriceTag({
  kobo,
  size = "md",
}: {
  kobo: number;
  size?: "sm" | "md" | "lg";
}) {
  const className =
    size === "lg"
      ? "text-3xl font-bold leading-9"
      : size === "sm"
        ? "text-sm font-semibold"
        : "text-xl font-bold leading-7";

  return (
    <span className={className}>
      {new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }).format(kobo / 100)}
    </span>
  );
}
