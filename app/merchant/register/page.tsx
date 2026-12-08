import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ApiOffline } from "@/components/ApiOffline";
import { MerchantRegisterForm } from "@/components/MerchantRegisterForm";
import { apiGet } from "@/lib/api";
import type { MarketSummary, MerchantMe } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Create a shop" };

const points = [
  "A market and section are created only if they do not already exist.",
  "Your shop, merchant account and session are written to MongoDB.",
  "Add real listings immediately; they stay visible while confirmed within seven days.",
];

export default async function MerchantRegisterPage() {
  const cookieHeader = (await cookies()).toString();
  const meResponse = await apiGet<MerchantMe>("/api/merchant/me", cookieHeader);
  if (meResponse) redirect("/merchant");

  const marketsResponse = await apiGet<MarketSummary[]>("/api/markets");

  if (!marketsResponse) {
    return (
      <div className="container-page py-12">
        <ApiOffline />
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <Link
        href="/merchant"
        className="inline-flex min-h-tap items-center text-sm font-semibold underline underline-offset-4 hover:bg-surface"
      >
        ← Back to sign in
      </Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_560px]">
        <section>
          <p className="label">Merchant onboarding</p>
          <h1 className="mt-3 max-w-xl font-display text-[clamp(2.4rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-tighter text-balance">
            Put your shop on the map.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-2 text-pretty">
            Register once with a real phone number, then publish the prices you actually
            charge. No fabricated shops, no placeholder prices.
          </p>

          <ul className="mt-8 space-y-4">
            {points.map((point, index) => (
              <li key={point} className="flex gap-4 border-t border-ink-3 pt-4">
                <p className="w-7 shrink-0 font-display text-xl font-semibold leading-none text-ink-2">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <p className="max-w-lg text-sm leading-6 text-ink-2">{point}</p>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-card border border-ink-3 bg-surface p-5">
            <p className="label">Data policy</p>
            <p className="mt-2 text-sm leading-6 text-ink-2">
              This build ships with an empty database. Markets, sections, shops, prices
              and media appear only when a real merchant or operator adds them.
            </p>
          </div>
        </section>

        <MerchantRegisterForm markets={marketsResponse.data} />
      </div>
    </div>
  );
}
