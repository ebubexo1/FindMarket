"use client";

import { useState } from "react";
import { LocateIcon, MapPinIcon } from "@/components/Icons";

type Props = {
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number | null, longitude: number | null) => void;
  disabled?: boolean;
};

function round(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function LocationPicker({ latitude, longitude, onChange, disabled = false }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [latText, setLatText] = useState(latitude?.toString() ?? "");
  const [lngText, setLngText] = useState(longitude?.toString() ?? "");

  const hasPin = latitude !== null && longitude !== null;

  function locate() {
    setError(null);
    if (!("geolocation" in navigator)) {
      setError("This browser cannot read your location. Enter the coordinates below.");
      return;
    }

    setBusy(true);

    // Chromium may report a timeout when permission is already blocked, so ask
    // the Permissions API first and give the merchant the right instruction.
    const start = () => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const nextLat = round(position.coords.latitude);
          const nextLng = round(position.coords.longitude);
          setLatText(String(nextLat));
          setLngText(String(nextLng));
          onChange(nextLat, nextLng);
          setAccuracy(Math.round(position.coords.accuracy));
          setBusy(false);
        },
        (cause) => {
          setBusy(false);
          setAccuracy(null);
          setError(
            cause.code === cause.PERMISSION_DENIED
              ? "Location permission was blocked. Allow it in the browser, or type the coordinates below."
              : cause.code === cause.TIMEOUT
                ? "Location took too long. Check that location services are on, move outdoors, and try again."
                : "Could not read your location. Enter the coordinates below.",
          );
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
      );
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "denied") {
            setBusy(false);
            setError(
              "Location permission is blocked for this site. Allow location in your browser settings, or type the coordinates below.",
            );
            return;
          }
          start();
        })
        .catch(start);
      return;
    }

    start();
  }

  function setManual(axis: "lat" | "lng", raw: string) {
    const nextLatText = axis === "lat" ? raw : latText;
    const nextLngText = axis === "lng" ? raw : lngText;
    setLatText(nextLatText);
    setLngText(nextLngText);
    setAccuracy(null);

    if (!nextLatText.trim() || !nextLngText.trim()) {
      onChange(null, null);
      return;
    }

    const nextLat = Number(nextLatText);
    const nextLng = Number(nextLngText);
    if (
      Number.isFinite(nextLat) &&
      Number.isFinite(nextLng) &&
      Math.abs(nextLat) <= 90 &&
      Math.abs(nextLng) <= 180
    ) {
      onChange(round(nextLat), round(nextLng));
    }
  }

  return (
    <div>
      <p className="inline-flex items-center gap-1.5 label">
        <MapPinIcon size={13} />
        Stall location
      </p>
      <p className="mt-1 text-2xs leading-5 text-ink-2">
        Shoppers get a map and a “Directions” button. Stand at your stall when you tap
        the button, so the pin is accurate.
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={busy || disabled}
          className="btn-secondary h-9 min-h-9 gap-1.5 px-3 text-2xs"
        >
          <LocateIcon size={14} />
          {busy ? "Finding you…" : hasPin ? "Update my location" : "Use my current location"}
        </button>
        {hasPin && (
          <button
            type="button"
            onClick={() => {
              setAccuracy(null);
              setLatText("");
              setLngText("");
              onChange(null, null);
            }}
            disabled={disabled}
            className="text-2xs font-semibold uppercase tracking-label text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Clear pin
          </button>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="latitude" className="text-2xs uppercase tracking-label text-ink-2">
            Latitude
          </label>
          <input
            id="latitude"
            type="number"
            inputMode="decimal"
            step="any"
            min={-90}
            max={90}
            value={latText}
            disabled={disabled}
            onChange={(event) => setManual("lat", event.target.value)}
            className="input mt-1 h-9 min-h-9 text-sm"
            placeholder="6.5244"
          />
        </div>
        <div>
          <label htmlFor="longitude" className="text-2xs uppercase tracking-label text-ink-2">
            Longitude
          </label>
          <input
            id="longitude"
            type="number"
            inputMode="decimal"
            step="any"
            min={-180}
            max={180}
            value={lngText}
            disabled={disabled}
            onChange={(event) => setManual("lng", event.target.value)}
            className="input mt-1 h-9 min-h-9 text-sm"
            placeholder="3.3792"
          />
        </div>
      </div>

      <p
        className={`mt-2 inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-2xs font-semibold ${
          hasPin ? "bg-surface text-fresh" : "bg-surface text-ink-2"
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${hasPin ? "bg-fresh" : "bg-ink-2"}`}
        />
        {hasPin
          ? `Pin set · ${latitude.toFixed(5)}, ${longitude.toFixed(5)}${
              accuracy !== null ? ` · ±${accuracy} m` : ""
            }`
          : "No pin yet. Shoppers will see the market, not your exact stall."}
      </p>

      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
