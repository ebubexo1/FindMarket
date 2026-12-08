import { redirect } from "next/navigation";
import { ApiOffline } from "@/components/ApiOffline";
import { EmptyState } from "@/components/EmptyState";
import { apiGet } from "@/lib/api";
import type { MarketSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Atlas" };

export default async function AtlasIndexPage() {
  const response = await apiGet<MarketSummary[]>("/api/markets");

  if (!response) {
    return (
      <div className="container-page py-12">
        <ApiOffline />
      </div>
    );
  }

  const first = response.data[0];
  if (!first) {
    return (
      <div className="container-page py-16">
        <EmptyState
          eyebrow="Atlas"
          title="No markets to navigate yet"
          body="Atlas routes attach to real markets. Create a shop to add the first market; route media can then be published for it."
          actionHref="/merchant/register"
          actionLabel="Create your shop"
        />
      </div>
    );
  }

  redirect(`/atlas/${first.slug}`);
}
