"use client";

import { useRef, useState } from "react";
import { apiUpload } from "@/lib/client";
import { CameraIcon } from "@/components/Icons";
import type { UploadDTO } from "@/lib/types";

type Kind = "shop" | "listing" | "atlas";

const MINIMUM: Record<Kind, { width: number; height: number }> = {
  shop: { width: 1000, height: 750 },
  listing: { width: 600, height: 600 },
  atlas: { width: 1000, height: 750 },
};

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";

type Props = {
  kind: Kind;
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
  hint?: string;
  required?: boolean;
  compact?: boolean;
  disabled?: boolean;
  allowRemove?: boolean;
};

function readDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not a readable image."));
    };
    image.src = url;
  });
}

export function ImageUploadField({
  kind,
  value,
  onChange,
  label,
  hint,
  required = false,
  compact = false,
  disabled = false,
  allowRemove = true,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [checked, setChecked] = useState<{ width: number; height: number; bytes: number } | null>(
    null,
  );

  const minimum = MINIMUM[kind];
  const shown = preview ?? value;

  async function handleFile(file: File | undefined) {
    if (!file || busy || disabled) return;
    setError(null);

    if (!ACCEPT.split(",").includes(file.type)) {
      setError("Use a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That photo is larger than 10 MB. Choose a smaller file.");
      return;
    }

    let dimensions: { width: number; height: number };
    try {
      dimensions = await readDimensions(file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read that image.");
      return;
    }

    if (dimensions.width < minimum.width || dimensions.height < minimum.height) {
      setError(
        `Photo is ${dimensions.width}×${dimensions.height}px. Use at least ${minimum.width}×${minimum.height}px so shoppers see it clearly.`,
      );
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);
    setBusy(true);

    try {
      const uploaded = await apiUpload<UploadDTO>("/api/uploads", file, kind);
      onChange(uploaded.url);
      setChecked({
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload that photo.");
    } finally {
      URL.revokeObjectURL(localPreview);
      setPreview(null);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function clear() {
    if (busy || disabled) return;
    setError(null);
    setChecked(null);
    onChange(null);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="label">
          {label}
          {required && <span className="ml-1 text-ink-2">(required)</span>}
        </p>
        {value && !busy && allowRemove && (
          <button
            type="button"
            onClick={clear}
            disabled={disabled}
            className="text-2xs font-semibold uppercase tracking-label text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Remove
          </button>
        )}
      </div>

      <div
        className={`mt-1.5 flex gap-3 rounded-card border border-dashed border-ink-3 bg-surface p-3 transition-colors duration-200 focus-within:border-ink/40 ${
          compact ? "items-center" : "flex-col sm:flex-row sm:items-center"
        }`}
        onDragOver={(event) => {
          if (busy || disabled) return;
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          void handleFile(event.dataTransfer.files?.[0]);
        }}
      >
        <div
          className={`relative shrink-0 overflow-hidden rounded-field border border-ink-3 bg-bg ${
            compact ? "h-14 w-14" : "aspect-[4/3] w-full sm:h-24 sm:w-32"
          }`}
        >
          {shown ? (
            <img
              src={shown}
              alt=""
              className="h-full w-full object-cover"
              decoding="async"
            />
          ) : (
            <span className="grid h-full place-items-center px-2 text-center text-ink-2">
              <span className="flex flex-col items-center gap-1.5">
                <CameraIcon size={compact ? 18 : 22} />
                <span className="text-[10px] font-semibold uppercase tracking-label">
                  No photo
                </span>
              </span>
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-bg/80 text-2xs font-semibold uppercase tracking-label">
              Checking…
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy || disabled}
              className="btn-secondary h-9 min-h-9 px-3 text-2xs"
            >
              {busy ? "Uploading…" : value ? "Replace photo" : "Choose photo"}
            </button>
            <span className="text-2xs text-ink-2">
              JPEG, PNG or WebP · max 10 MB
            </span>
          </div>

          <p className="mt-1.5 text-2xs leading-5 text-ink-2">
            {checked
              ? `Clear enough: ${checked.width}×${checked.height}px · ${Math.round(
                  checked.bytes / 1024,
                )} KB`
              : hint ??
                `At least ${minimum.width}×${minimum.height}px. Blurry, dark or low-resolution photos are rejected.`}
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={busy || disabled}
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
