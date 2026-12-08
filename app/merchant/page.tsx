import { cookies } from "next/headers";
import { ApiOffline } from "@/components/ApiOffline";
import { LogoutButton } from "@/components/LogoutButton";
import { MerchantDashboard } from "@/components/MerchantDashboard";
import { MerchantLoginForm } from "@/components/MerchantLoginForm";
import { ClockIcon } from "@/components/Icons";
import { apiGet } from "@/lib/api";
import type { MerchantListingsPayload, MerchantMe } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Merchant workspace" };

const benefits = [
  {
    number: "01",
    title: "Update a price in three taps",
    body: "Open the workspace, type the new price, save. No forms to hunt for.",
  },
  {
    number: "02",
    title: "Confirm stock in one tap",
    body: "Confirm fresh resets the seven-day clock so your listing stays in search.",
  },
  {
    number: "03",
    title: "See real demand",
    body: "Contact intents from shoppers show which listings are pulling people to your stall.",
  },
];

export default async function MerchantPage() {
  const cookieHeader = (await cookies()).toString();
  const meResponse = await apiGet<MerchantMe>("/api/merchant/me", cookieHeader);

  if (!meResponse) {
    return (
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-grid-lines bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]"
        />

        <div className="container-page relative py-12 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-16">
            <section>
              <span className="inline-flex items-center gap-2 rounded-pill border border-ink-3 bg-surface-2/80 px-3 py-1.5 text-xs font-semibold text-ink-2">
                <ClockIcon size={14} />
                Merchant workspace
              </span>
              <h1 className="mt-5 max-w-xl font-display text-[clamp(2.5rem,5.5vw,4rem)] font-semibold leading-[0.98] tracking-tighter text-balance">
                Your shop, kept fresh.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-2 text-pretty">
                FindMarket hides stale prices. Sign in, confirm what you have, and your
                shop stays visible to shoppers walking the market today.
              </p>

              <ol className="mt-10 max-w-xl">
                {benefits.map((benefit) => (
                  <li
                    key={benefit.number}
                    className="flex gap-5 border-t border-ink-3 py-5"
                  >
                    <p className="w-9 shrink-0 font-display text-2xl font-semibold leading-none text-ink-2">
                      {benefit.number}
                    </p>
                    <div>
                      <h2 className="text-base font-semibold tracking-tight">
                        {benefit.title}
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-ink-2">{benefit.body}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-8 max-w-xl rounded-card bg-surface p-5">
                <p className="text-2xs font-semibold uppercase tracking-label text-ink-2">
                  How sessions work
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-2">
                  A 30-day HTTP-only session cookie is issued by the Node.js API and
                  stored in MongoDB. The app tier stays stateless; any instance can serve
                  any request.
                </p>
              </div>
            </section>

            <div className="lg:pt-2">
              <MerchantLoginForm />
              <p className="mt-3 px-1 text-xs leading-5 text-ink-2">
                If the form cannot reach the API, start the stack with{" "}
                <code className="rounded bg-surface px-1.5 py-0.5 font-semibold text-ink">
                  npm run dev
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const listingsResponse = await apiGet<MerchantListingsPayload>(
    "/api/merchant/listings",
    cookieHeader,
  );

  if (!listingsResponse) {
    return (
      <div className="container-page py-16">
        <ApiOffline />
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-xs text-ink-2">
          Signed in as <span className="font-semibold text-ink">{meResponse.data.merchant.name}</span>
        </p>
        <LogoutButton />
      </div>
      <MerchantDashboard
        merchant={meResponse.data.merchant}
        listings={listingsResponse.data.listings}
        freshnessDays={listingsResponse.data.freshnessDays}
      />
    </div>
  );
}
