"use client";

import QRCode from "react-qr-code";

type CodQrImageProps = {
  /** UPI deep link from Razorpay image_content (preferred). */
  content?: string | null;
  /** Branded Razorpay card URL — fallback when image_content unavailable. */
  fallbackSrc?: string | null;
  size?: number;
  className?: string;
  /** When false, never show Razorpay card URL (counter / staff QR). */
  brandedFallback?: boolean;
};

function normalizedQrContent(raw: string): { kind: "data-url" | "payload"; value: string } {
  const trimmed = raw.trim();
  if (trimmed.startsWith("data:")) {
    return { kind: "data-url", value: trimmed };
  }
  return { kind: "payload", value: trimmed };
}

export function CodQrImage({
  content,
  fallbackSrc,
  size = 280,
  className = "",
  brandedFallback = true,
}: CodQrImageProps) {
  if (content) {
    const normalized = normalizedQrContent(content);
    const qrSize = size - 32;
    if (normalized.kind === "data-url") {
      return (
        <div
          className={`mx-auto rounded-2xl border-2 border-gray-200 bg-white p-4 ${className}`}
          style={{ width: size, height: size }}
        >
          <img
            src={normalized.value}
            alt="UPI QR code"
            draggable={false}
            className="h-full w-full object-contain"
          />
        </div>
      );
    }
    return (
      <div
        className={`mx-auto rounded-2xl border-2 border-gray-200 bg-white p-4 ${className}`}
        style={{ width: size }}
      >
        <QRCode
          value={normalized.value}
          size={qrSize}
          level="M"
          bgColor="#ffffff"
          fgColor="#000000"
        />
      </div>
    );
  }

  if (fallbackSrc) {
    if (!brandedFallback) {
      return (
        <div
          className={`mx-auto rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-950 ${className}`}
          style={{ maxWidth: size }}
        >
          Scan-only QR is not available yet. Retry in a moment or use payment link.
        </div>
      );
    }
    return (
      <div
        className={`mx-auto overflow-hidden rounded-2xl border-2 border-gray-200 bg-white ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={fallbackSrc}
          alt="UPI QR code"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return null;
}
