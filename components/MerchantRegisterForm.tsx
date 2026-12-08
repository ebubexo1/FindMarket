"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiJson } from "@/lib/client";
import type { MarketSummary, MerchantMe, SectionSummary } from "@/lib/types";
import { ImageUploadField } from "@/components/ImageUploadField";
import { LocationPicker } from "@/components/LocationPicker";

type Props = {
  markets: MarketSummary[];
};

export function MerchantRegisterForm({ markets }: Props) {
  const [mode, setMode] = useState<"existing" | "new">(
    markets.length > 0 ? "existing" : "new",
  );
  const [marketSlug, setMarketSlug] = useState(markets[0]?.slug ?? "");
  const [sections, setSections] = useState<SectionSummary[]>([]);
  const [sectionChoice, setSectionChoice] = useState("__new");
  const [loadingSections, setLoadingSections] = useState(false);

  const [merchantName, setMerchantName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [marketName, setMarketName] = useState("");
  const [marketCity, setMarketCity] = useState("");
  const [sectionName, setSectionName] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (mode !== "existing" || !marketSlug) {
      setSections([]);
      setSectionChoice("__new");
      return;
    }

    setLoadingSections(true);
    apiJson<SectionSummary[]>(`/api/markets/${encodeURIComponent(marketSlug)}/sections`)
      .then((list) => {
        if (cancelled) return;
        setSections(list);
        setSectionChoice(list[0]?.slug ?? "__new");
      })
      .catch(() => {
        if (cancelled) return;
        setSections([]);
        setSectionChoice("__new");
      })
      .finally(() => {
        if (!cancelled) setLoadingSections(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, marketSlug]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (mode === "existing" && !marketSlug) {
      setError("Choose a market.");
      return;
    }
    if (mode === "new" && (!marketName.trim() || !marketCity.trim())) {
      setError("Enter the market name and city.");
      return;
    }
    if (sectionChoice === "__new" && !sectionName.trim()) {
      setError("Enter a section name.");
      return;
    }
    if (!photoUrl) {
      setError("Add a clear storefront photo so shoppers can recognise your stall.");
      return;
    }
    if ((latitude === null) !== (longitude === null)) {
      setError("Set both coordinates, or clear the pin.");
      return;
    }

    const payload: Record<string, unknown> = {
      merchantName: merchantName.trim(),
      phone: phone.trim(),
      password,
      shopName: shopName.trim(),
      description: description.trim() || undefined,
      photoUrl,
      latitude,
      longitude,
    };

    if (mode === "existing") {
      payload.marketSlug = marketSlug;
      if (sectionChoice === "__new") payload.sectionName = sectionName.trim();
      else payload.sectionSlug = sectionChoice;
    } else {
      payload.marketName = marketName.trim();
      payload.marketCity = marketCity.trim();
      payload.sectionName = sectionName.trim();
    }

    setBusy(true);
    try {
      await apiJson<MerchantMe>("/api/merchant/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      window.location.assign("/merchant");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the shop.");
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-panel border border-ink-3 bg-surface-2 p-6 shadow-card sm:p-7"
    >
      <p className="label">Create a shop</p>
      <h2 className="mt-1 font-display text-2xl font-semibold leading-tight tracking-tight">
        Publish real prices, not placeholders.
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-2">
        This creates a market (if new), a section, your shop and your merchant login in
        MongoDB. Nothing is pre-filled.
      </p>

      <fieldset className="mt-7 border-t border-ink-3 pt-6">
        <legend className="label">1 · Your account</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="merchantName" className="label">
              Your name
            </label>
            <input
              id="merchantName"
              required
              minLength={2}
              maxLength={60}
              value={merchantName}
              onChange={(event) => setMerchantName(event.target.value)}
              className="input mt-1.5"
              placeholder="e.g. Kola Adeyemi"
            />
          </div>
          <div>
            <label htmlFor="phone" className="label">
              Phone number
            </label>
            <input
              id="phone"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="input mt-1.5"
              placeholder="0803 000 0000"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="password" className="label">
              PIN (4+ characters)
            </label>
            <input
              id="password"
              required
              type="password"
              minLength={4}
              maxLength={72}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input mt-1.5"
              placeholder="Choose a PIN"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-6 border-t border-ink-3 pt-5">
        <legend className="label">2 · Your shop</legend>
        <div className="mt-3 grid gap-3">
          <div>
            <label htmlFor="shopName" className="label">
              Shop name
            </label>
            <input
              id="shopName"
              required
              minLength={2}
              maxLength={80}
              value={shopName}
              onChange={(event) => setShopName(event.target.value)}
              className="input mt-1.5"
              placeholder="e.g. Kola Phones"
            />
          </div>
          <ImageUploadField
            kind="shop"
            value={photoUrl}
            onChange={setPhotoUrl}
            label="Storefront photo"
            hint="A straight-on photo of your stall with the signboard visible. This is what shoppers use to confirm they are at the right shop."
            required
            allowRemove={false}
          />
          <div>
            <label htmlFor="description" className="label">
              What do you sell? (optional)
            </label>
            <textarea
              id="description"
              rows={3}
              maxLength={300}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="input mt-1.5 py-2"
              placeholder="New and pre-owned phones, chargers and repairs."
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-6 border-t border-ink-3 pt-5">
        <legend className="label">3 · Where is it?</legend>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("existing")}
            disabled={markets.length === 0}
            className={`min-h-tap rounded-card border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              mode === "existing"
                ? "border-ink bg-ink text-bg"
                : "border-ink-3 bg-bg hover:border-ink"
            }`}
          >
            Existing market
          </button>
          <button
            type="button"
            onClick={() => setMode("new")}
            className={`min-h-tap rounded-card border px-3 text-sm font-semibold transition-colors ${
              mode === "new"
                ? "border-ink bg-ink text-bg"
                : "border-ink-3 bg-bg hover:border-ink"
            }`}
          >
            New market
          </button>
        </div>

        {mode === "existing" ? (
          <div className="mt-3 grid gap-3">
            <div>
              <label htmlFor="marketSlug" className="label">
                Market
              </label>
              <select
                id="marketSlug"
                value={marketSlug}
                onChange={(event) => setMarketSlug(event.target.value)}
                className="input mt-1.5"
              >
                {markets.map((market) => (
                  <option key={market.id} value={market.slug}>
                    {market.name} · {market.city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sectionChoice" className="label">
                Section
              </label>
              <select
                id="sectionChoice"
                value={sectionChoice}
                onChange={(event) => setSectionChoice(event.target.value)}
                disabled={loadingSections}
                className="input mt-1.5"
              >
                {sections.map((section) => (
                  <option key={section.id} value={section.slug}>
                    {section.name}
                  </option>
                ))}
                <option value="__new">＋ New section…</option>
              </select>
              {loadingSections && (
                <p className="mt-1 text-2xs text-ink-2">Loading sections…</p>
              )}
            </div>

            {sectionChoice === "__new" && (
              <div>
                <label htmlFor="sectionName" className="label">
                  New section name
                </label>
                <input
                  id="sectionName"
                  required
                  minLength={2}
                  maxLength={80}
                  value={sectionName}
                  onChange={(event) => setSectionName(event.target.value)}
                  className="input mt-1.5"
                  placeholder="e.g. Phones & Accessories"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="marketName" className="label">
                Market name
              </label>
              <input
                id="marketName"
                required
                minLength={2}
                maxLength={80}
                value={marketName}
                onChange={(event) => setMarketName(event.target.value)}
                className="input mt-1.5"
                placeholder="e.g. Computer Village"
              />
            </div>
            <div>
              <label htmlFor="marketCity" className="label">
                City
              </label>
              <input
                id="marketCity"
                required
                minLength={2}
                maxLength={60}
                value={marketCity}
                onChange={(event) => setMarketCity(event.target.value)}
                className="input mt-1.5"
                placeholder="e.g. Lagos"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="sectionName" className="label">
                Section name
              </label>
              <input
                id="sectionName"
                required
                minLength={2}
                maxLength={80}
                value={sectionName}
                onChange={(event) => setSectionName(event.target.value)}
                className="input mt-1.5"
                placeholder="e.g. Phones & Accessories"
              />
            </div>
          </div>
        )}

        <div className="mt-4 border-t border-ink-3 pt-4">
          <LocationPicker
            latitude={latitude}
            longitude={longitude}
            onChange={(nextLatitude, nextLongitude) => {
              setLatitude(nextLatitude);
              setLongitude(nextLongitude);
            }}
          />
        </div>
      </fieldset>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-card border border-warn/40 bg-warn/10 px-3 py-2 text-sm font-semibold text-warn"
        >
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
        {busy ? "Creating shop…" : "Create shop and sign in"}
      </button>

      <p className="mt-4 text-sm text-ink-2">
        Already have an account?{" "}
        <Link href="/merchant" className="font-semibold text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
