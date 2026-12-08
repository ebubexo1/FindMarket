"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckIcon,
  CompassIcon,
  NavigationIcon,
  PhoneIcon,
  VolumeIcon,
  VolumeOffIcon,
  WhatsAppIcon,
} from "@/components/Icons";
import {
  bearingDegrees,
  clamp,
  compassPoint,
  formatDistance,
  formatEta,
  haversineMeters,
  niceRange,
  normalizeDegrees,
  polarPoint,
  turnInstruction,
} from "@/lib/geo";

type Props = {
  shopName: string;
  shopSlug: string;
  phone: string | null;
  photoUrl: string | null;
  latitude: number;
  longitude: number;
  marketName: string;
  marketSlug: string;
  sectionName: string;
  mapsUrl: string;
};

type Phase = "idle" | "locating" | "navigating" | "arrived" | "error";

type Fix = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

const MILESTONES = [200, 100, 50, 20, 10];

function telHref(phone: string | null): string | null {
  return phone ? `tel:${phone}` : null;
}

function whatsappHref(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "").replace(/^0/, "234");
  return digits ? `https://wa.me/${digits}` : null;
}

export function LiveNavigator({
  shopName,
  shopSlug,
  phone,
  photoUrl,
  latitude,
  longitude,
  marketName,
  marketSlug,
  sectionName,
  mapsUrl,
}: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [fix, setFix] = useState<Fix | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [range, setRange] = useState<number | null>(null);
  const [startDistance, setStartDistance] = useState<number | null>(null);
  const [arrivalAccuracy, setArrivalAccuracy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);

  const watchRef = useRef<number | null>(null);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const spokenRef = useRef<Set<number>>(new Set());
  const startDistanceRef = useRef<number | null>(null);
  const rangeRef = useRef<number | null>(null);
  const arrivedRef = useRef(false);
  const soundRef = useRef(true);
  const headingRef = useRef<number | null>(null);
  const lastHeadingAtRef = useRef(0);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-NG";
      utterance.rate = 1.02;
      utterance.pitch = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      // Voice is an enhancement; the screen still shows every instruction.
    }
  }, []);

  const cancelSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const clearWatch = useCallback(() => {
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  const releaseWake = useCallback(() => {
    const lock = wakeRef.current;
    wakeRef.current = null;
    if (lock) void lock.release().catch(() => undefined);
  }, []);

  const acquireWake = useCallback(async () => {
    if (wakeRef.current || !("wakeLock" in navigator)) return;
    try {
      wakeRef.current = await navigator.wakeLock.request("screen");
    } catch {
      // Battery saver or an unsupported browser: navigation still works.
    }
  }, []);

  const setCompassHeading = useCallback((next: number) => {
    const now = performance.now();
    if (now - lastHeadingAtRef.current < 80) return;

    const previous = headingRef.current;
    const change =
      previous === null
        ? 180
        : Math.abs(((next - previous + 540) % 360) - 180);
    if (change < 2) return;

    lastHeadingAtRef.current = now;
    headingRef.current = next;
    setHeading(next);
  }, []);

  useEffect(() => {
    const absolute = (event: DeviceOrientationEvent) => {
      if (typeof event.alpha === "number" && Number.isFinite(event.alpha)) {
        setCompassHeading(normalizeDegrees(360 - event.alpha));
      }
    };
    const relative = (event: DeviceOrientationEvent) => {
      const webkit = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkit === "number" && Number.isFinite(webkit)) {
        setCompassHeading(normalizeDegrees(webkit));
      }
    };

    window.addEventListener("deviceorientationabsolute", absolute);
    window.addEventListener("deviceorientation", relative);
    return () => {
      window.removeEventListener("deviceorientationabsolute", absolute);
      window.removeEventListener("deviceorientation", relative);
    };
  }, [setCompassHeading]);

  useEffect(() => {
    const ctor = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
      | undefined;
    if (typeof ctor?.requestPermission === "function") {
      setCompassPermissionNeeded(true);
    }
  }, []);

  useEffect(() => {
    if (phase !== "navigating") return;
    const onVisibility = () => {
      if (document.visibilityState === "visible" && !wakeRef.current) {
        void acquireWake();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [acquireWake, phase]);

  useEffect(
    () => () => {
      clearWatch();
      releaseWake();
      cancelSpeech();
    },
    [cancelSpeech, clearWatch, releaseWake],
  );

  const announce = useCallback(
    (meters: number) => {
      if (arrivedRef.current) return;
      for (const milestone of MILESTONES) {
        if (meters <= milestone && !spokenRef.current.has(milestone)) {
          spokenRef.current.add(milestone);
          const message =
            milestone === 10
              ? `Almost there. ${shopName} is just ahead.`
              : `${milestone} metres to ${shopName}.`;
          setAnnouncement(message);
          if (soundRef.current) speak(message);
          return;
        }
      }
    },
    [shopName, speak],
  );

  const arrive = useCallback(
    (accuracy: number) => {
      if (arrivedRef.current) return;
      arrivedRef.current = true;
      clearWatch();
      releaseWake();
      setPhase("arrived");
      setNotice(null);
      setArrivalAccuracy(Number.isFinite(accuracy) ? Math.round(accuracy) : null);
      const message = `You have arrived at ${shopName}.`;
      setAnnouncement(message);
      if (soundRef.current) speak(message);
      const activation = (
        navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }
      ).userActivation;
      if (typeof navigator.vibrate === "function" && (activation?.hasBeenActive ?? true)) {
        navigator.vibrate([80, 60, 120]);
      }
    },
    [clearWatch, releaseWake, shopName, speak],
  );

  const handlePosition = useCallback(
    (position: GeolocationPosition) => {
      const {
        latitude: nextLatitude,
        longitude: nextLongitude,
        accuracy,
      } = position.coords;
      if (!Number.isFinite(nextLatitude) || !Number.isFinite(nextLongitude)) return;

      const safeAccuracy =
        Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 15;
      const nextDistance = haversineMeters(
        nextLatitude,
        nextLongitude,
        latitude,
        longitude,
      );

      setFix({
        latitude: nextLatitude,
        longitude: nextLongitude,
        accuracy: safeAccuracy,
      });
      setPhase((current) => (current === "arrived" ? current : "navigating"));
      setNotice(null);

      if (startDistanceRef.current === null) {
        const start = Math.max(nextDistance, 20);
        startDistanceRef.current = start;
        setStartDistance(start);
        const nextRange = niceRange(start);
        rangeRef.current = nextRange;
        setRange(nextRange);
      }

      // Do not claim arrival while the fix is too coarse to tell.
      const radius = Math.max(12, Math.min(35, safeAccuracy * 1.5));
      if (nextDistance <= radius) {
        arrive(safeAccuracy);
        return;
      }

      announce(nextDistance);
    },
    [announce, arrive, latitude, longitude],
  );

  const handleError = useCallback(
    (positionError: GeolocationPositionError) => {
      if (positionError.code === 1) {
        clearWatch();
        releaseWake();
        setPhase("error");
        setError(
          "Location permission is blocked for this site. Allow location in your browser settings, then try again.",
        );
        return;
      }
      setNotice(
        positionError.code === 3
          ? "GPS is still searching. Move outdoors or near a window."
          : "GPS signal is weak. Move outdoors and keep the screen on.",
      );
    },
    [clearWatch, releaseWake],
  );

  const startNavigation = useCallback(async () => {
    setError(null);
    setNotice(null);
    setFix(null);
    setHeading(null);
    headingRef.current = null;
    setStartDistance(null);
    setRange(null);
    setArrivalAccuracy(null);
    setAnnouncement(null);
    startDistanceRef.current = null;
    rangeRef.current = null;
    spokenRef.current.clear();
    arrivedRef.current = false;
    setPhase("locating");

    if (!("geolocation" in navigator)) {
      setPhase("error");
      setError(
        "This browser cannot read your location. Open the pin in Google Maps instead.",
      );
      return;
    }

    if (navigator.permissions?.query) {
      try {
        const status = await navigator.permissions.query({ name: "geolocation" });
        if (status.state === "denied") {
          setPhase("error");
          setError(
            "Location permission is blocked for this site. Allow location in your browser settings, then try again.",
          );
          return;
        }
      } catch {
        // The Permissions API is optional; watchPosition can still ask.
      }
    }

    clearWatch();
    void acquireWake();

    try {
      watchRef.current = navigator.geolocation.watchPosition(
        handlePosition,
        handleError,
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 20_000 },
      );
    } catch {
      setPhase("error");
      setError(
        "Location could not start on this device. Try another browser, or open the pin in Google Maps.",
      );
      return;
    }

    if (soundRef.current) speak(`Walking to ${shopName}.`);
  }, [
    acquireWake,
    clearWatch,
    handleError,
    handlePosition,
    shopName,
    speak,
  ]);

  const stopNavigation = useCallback(() => {
    clearWatch();
    releaseWake();
    cancelSpeech();
    setPhase("idle");
    setFix(null);
    setHeading(null);
    headingRef.current = null;
    setStartDistance(null);
    setRange(null);
    startDistanceRef.current = null;
    rangeRef.current = null;
    arrivedRef.current = false;
    spokenRef.current.clear();
    setNotice(null);
    setError(null);
    setAnnouncement(null);
  }, [cancelSpeech, clearWatch, releaseWake]);

  const enableCompass = useCallback(async () => {
    const ctor = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
      | undefined;
    try {
      const result = await ctor?.requestPermission?.();
      if (result === "granted") {
        setCompassPermissionNeeded(false);
        setNotice(null);
      } else {
        setNotice("Compass permission was blocked. Navigation still works north-up.");
      }
    } catch {
      setNotice("Compass is not available here. Navigation still works north-up.");
    }
  }, []);

  function toggleSound() {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    if (next) speak("Voice guidance on.");
    else cancelSpeech();
  }

  const distance = fix
    ? haversineMeters(fix.latitude, fix.longitude, latitude, longitude)
    : null;
  const bearing =
    fix !== null
      ? bearingDegrees(fix.latitude, fix.longitude, latitude, longitude)
      : null;
  const relative = bearing !== null ? normalizeDegrees(bearing - (heading ?? 0)) : null;
  const instruction =
    bearing !== null
      ? heading !== null
        ? turnInstruction(bearing, heading)
        : `Head ${compassPoint(bearing)}`
      : null;
  const rangeValue = range ?? 200;
  const progress =
    distance !== null && startDistance !== null && startDistance > 0
      ? clamp(1 - distance / startDistance, 0, 1)
      : 0;
  const accuracy = fix?.accuracy ?? null;

  const tel = telHref(phone);
  const whatsapp = whatsappHref(phone);

  return (
    <div className="rounded-panel bg-invert p-5 text-on-invert shadow-lift sm:p-7">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement ?? ""}
      </p>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label text-on-invert/55">Live navigation</p>
          <h1 className="mt-1 truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            {shopName}
          </h1>
          <p className="mt-0.5 truncate text-xs text-on-invert/55">
            {marketName} · {sectionName}
          </p>
        </div>
        {phase === "navigating" && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-fresh/15 px-2.5 py-1 text-2xs font-semibold text-fresh">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-fresh" />
            Live
          </span>
        )}
      </div>

      {phase === "idle" && (
        <>
          <div className="mt-6">
            <Radar
              distance={null}
              range={200}
              relativeBearing={null}
              heading={null}
              accuracy={null}
              scanning={false}
              label={`Ready to guide you to ${shopName}`}
              shopName={shopName}
            />
          </div>
          <p className="mt-5 text-pretty text-sm leading-6 text-on-invert/70">
            Walk to the exact stall with live distance, a direction arrow and an
            arrival alert — all inside FindMarket. No map app, no spelling, no
            guessing which aisle.
          </p>
          <button
            type="button"
            onClick={() => void startNavigation()}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-on-invert px-5 text-sm font-semibold text-invert transition duration-200 ease-spring hover:opacity-90 active:scale-[0.99]"
          >
            <NavigationIcon size={18} />
            Start live guidance
          </button>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/80 transition hover:bg-on-invert/10 hover:text-on-invert"
          >
            Open in Google Maps instead
          </a>
          <p className="mt-4 flex items-start gap-2 text-2xs leading-5 text-on-invert/45">
            <CompassIcon size={14} className="mt-0.5 shrink-0" />
            Your GPS stays on this phone. FindMarket receives no location data.
          </p>
        </>
      )}

      {phase === "locating" && (
        <>
          <div className="mt-3">
            <Radar
              distance={null}
              range={200}
              relativeBearing={null}
              heading={null}
              accuracy={null}
              scanning
              label="Finding your position"
              shopName={shopName}
            />
          </div>
          <h2 className="text-center font-display text-xl font-semibold tracking-tight">
            Finding your position…
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-center text-sm leading-6 text-on-invert/60">
            Stand still for a moment. GPS is fastest outdoors, away from a roof.
          </p>
          {notice && (
            <p role="status" className="mt-3 text-center text-sm font-semibold text-warn">
              {notice}
            </p>
          )}
          <button
            type="button"
            onClick={stopNavigation}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/80 transition hover:bg-on-invert/10 hover:text-on-invert"
          >
            Cancel
          </button>
        </>
      )}

      {phase === "error" && (
        <>
          <div className="mt-6 grid place-items-center">
            <span className="grid h-16 w-16 place-items-center rounded-full border border-on-invert/20 text-on-invert/70">
              <CompassIcon size={28} />
            </span>
          </div>
          <h2 className="mt-5 text-center font-display text-xl font-semibold tracking-tight">
            We can’t read your location.
          </h2>
          <p role="alert" className="mx-auto mt-2 max-w-sm text-center text-sm leading-6 text-on-invert/65">
            {error}
          </p>
          <button
            type="button"
            onClick={() => void startNavigation()}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-on-invert px-5 text-sm font-semibold text-invert transition hover:opacity-90"
          >
            Try again
          </button>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/80 transition hover:bg-on-invert/10 hover:text-on-invert"
          >
            Open in Google Maps
          </a>
          <Link
            href={`/shop/${shopSlug}`}
            className="mt-4 block text-center text-xs font-semibold text-on-invert/55 underline-offset-4 hover:text-on-invert hover:underline"
          >
            Back to the shop
          </Link>
        </>
      )}

      {phase === "navigating" && distance !== null && bearing !== null && (
        <>
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className="font-display text-[clamp(3.4rem,15vw,5.2rem)] font-semibold leading-[0.85] tracking-tighter">
                {formatDistance(distance)}
              </p>
              <p className="mt-2 text-sm font-semibold text-on-invert/85">
                {instruction}
              </p>
              <p className="mt-0.5 text-xs text-on-invert/50">
                {formatEta(distance)} walk · {Math.round(progress * 100)}% there
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={sound}
              aria-label={sound ? "Mute voice guidance" : "Enable voice guidance"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-on-invert/15 text-on-invert/70 transition hover:bg-on-invert/10 hover:text-on-invert"
            >
              {sound ? <VolumeIcon size={18} /> : <VolumeOffIcon size={18} />}
            </button>
          </div>

          <div className="mt-2">
            <Radar
              distance={distance}
              range={rangeValue}
              relativeBearing={relative}
              heading={heading}
              accuracy={accuracy}
              scanning={false}
              label={`${shopName} is ${formatDistance(distance)} away. ${instruction}.`}
              shopName={shopName}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <span
              className={`inline-flex min-h-9 items-center justify-center rounded-pill px-3 text-2xs font-semibold ${
                accuracy !== null && accuracy <= 30
                  ? "bg-fresh/15 text-fresh"
                  : "bg-warn/15 text-warn"
              }`}
            >
              {accuracy !== null ? `GPS ±${Math.round(accuracy)} m` : "GPS live"}
            </span>
            <span className="inline-flex min-h-9 items-center justify-center rounded-pill bg-on-invert/10 px-3 text-2xs font-semibold text-on-invert/70">
              {heading !== null ? "Compass on" : "North-up"}
            </span>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-on-invert/10">
            <div
              className="h-full rounded-full bg-fresh transition-[width] duration-700 ease-out"
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>

          {notice && (
            <p className="mt-3 text-center text-xs font-semibold text-warn">{notice}</p>
          )}

          {compassPermissionNeeded && heading === null && (
            <button
              type="button"
              onClick={() => void enableCompass()}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/80 transition hover:bg-on-invert/10 hover:text-on-invert"
            >
              <CompassIcon size={16} />
              Enable compass arrow
            </button>
          )}

          <button
            type="button"
            onClick={stopNavigation}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/80 transition hover:bg-on-invert/10 hover:text-on-invert"
          >
            End navigation
          </button>

          <p className="mt-4 text-center text-2xs leading-5 text-on-invert/45">
            Direct line to the stall pin. For the last aisle, follow the{" "}
            <Link
              href={`/atlas/${marketSlug}`}
              className="font-semibold text-on-invert/70 underline underline-offset-2 hover:text-on-invert"
            >
              Atlas photos
            </Link>
            .
          </p>
        </>
      )}

      {phase === "arrived" && (
        <>
          <div className="mt-6 grid place-items-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-fresh/15 text-fresh">
              <CheckIcon size={38} />
            </span>
          </div>
          <h2 className="mt-5 text-center font-display text-3xl font-semibold tracking-tight">
            You’re here.
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-6 text-on-invert/65">
            Look for {shopName} at {marketName}
            {arrivalAccuracy !== null ? ` · GPS ±${arrivalAccuracy} m` : ""}.
          </p>

          {photoUrl && (
            <img
              src={photoUrl}
              alt={`Storefront of ${shopName}`}
              className="mt-5 aspect-[4/3] w-full rounded-card border border-on-invert/10 object-cover"
            />
          )}

          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {tel && (
              <a
                href={tel}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill bg-on-invert px-4 text-sm font-semibold text-invert transition hover:opacity-90"
              >
                <PhoneIcon size={16} />
                Call the shop
              </a>
            )}
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/85 transition hover:bg-on-invert/10"
              >
                <WhatsAppIcon size={16} />
                WhatsApp
              </a>
            )}
            <Link
              href={`/shop/${shopSlug}`}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-pill px-4 text-sm font-semibold transition ${
                tel
                  ? "border border-on-invert/20 text-on-invert/85 hover:bg-on-invert/10"
                  : "bg-on-invert text-invert hover:opacity-90"
              }`}
            >
              Browse the shop
            </Link>
            <button
              type="button"
              onClick={() => void startNavigation()}
              className="inline-flex min-h-11 items-center justify-center rounded-pill border border-on-invert/20 px-4 text-sm font-semibold text-on-invert/85 transition hover:bg-on-invert/10"
            >
              Navigate again
            </button>
          </div>

          <p className="mt-4 text-center text-2xs leading-5 text-on-invert/45">
            The pin was set by the merchant at the stall. If it feels off, call
            before you keep searching.
          </p>
        </>
      )}
    </div>
  );
}

type RadarProps = {
  distance: number | null;
  range: number;
  relativeBearing: number | null;
  heading: number | null;
  accuracy: number | null;
  scanning: boolean;
  label: string;
  shopName: string;
};

function Radar({
  distance,
  range,
  relativeBearing,
  heading,
  accuracy,
  scanning,
  label,
  shopName,
}: RadarProps) {
  const center = 160;
  const radius = 132;
  const angle = relativeBearing ?? 35;
  const ratio = distance === null ? 0.74 : clamp(distance / Math.max(range, 1), 0, 1);
  const stall = polarPoint(center, center, Math.max(14, ratio * radius), angle);
  const north = polarPoint(
    center,
    center,
    radius - 13,
    heading === null ? 0 : normalizeDegrees(-heading),
  );
  const accuracyRadius =
    accuracy === null ? 0 : clamp((accuracy / Math.max(range, 1)) * radius, 8, radius);

  return (
    <svg
      viewBox="0 0 320 320"
      className="mx-auto h-auto w-full max-w-[330px] text-on-invert"
      role="img"
      aria-label={label}
    >
      <circle cx={center} cy={center} r={radius} fill="currentColor" fillOpacity={0.03} />

      {[0.25, 0.5, 0.75, 1].map((fraction) => (
        <circle
          key={fraction}
          cx={center}
          cy={center}
          r={radius * fraction}
          fill="none"
          stroke="currentColor"
          strokeOpacity={fraction === 1 ? 0.26 : 0.12}
          strokeWidth={1}
          strokeDasharray={fraction === 1 ? undefined : "3 7"}
        />
      ))}

      <line
        x1={center - radius}
        y1={center}
        x2={center + radius}
        y2={center}
        stroke="currentColor"
        strokeOpacity={0.08}
      />
      <line
        x1={center}
        y1={center - radius}
        x2={center}
        y2={center + radius}
        stroke="currentColor"
        strokeOpacity={0.08}
      />

      <text
        x={north.x}
        y={north.y + 4}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="currentColor"
        opacity={0.55}
      >
        N
      </text>
      <text
        x={center}
        y={center + radius - 6}
        textAnchor="middle"
        fontSize="10"
        fontWeight="600"
        fill="currentColor"
        opacity={0.4}
      >
        {formatDistance(range)} range
      </text>

      {scanning && (
        <g className="radar-sweep" style={{ transformOrigin: `${center}px ${center}px` }}>
          <line
            x1={center}
            y1={center}
            x2={center}
            y2={center - radius}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={1.5}
          />
        </g>
      )}

      {accuracyRadius > 0 && (
        <circle
          cx={center}
          cy={center}
          r={accuracyRadius}
          fill="currentColor"
          fillOpacity={0.06}
        />
      )}

      {distance !== null && (
        <line
          x1={center}
          y1={center}
          x2={stall.x}
          y2={stall.y}
          stroke="currentColor"
          strokeOpacity={0.22}
          strokeDasharray="4 6"
        />
      )}

      <g transform={`translate(${stall.x} ${stall.y})`}>
        <circle
          className="radar-ping fill-fresh"
          r={15}
          fillOpacity={0.25}
          aria-hidden="true"
        />
        <circle className="fill-fresh" r={7} />
        <circle className="fill-invert" r={3} />
      </g>

      <circle
        cx={center}
        cy={center}
        r={9}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeWidth={1.5}
      />
      <circle cx={center} cy={center} r={4} fill="currentColor" />
      <title>{`${shopName} is ${distance === null ? "ahead" : formatDistance(distance)} away`}</title>
    </svg>
  );
}
