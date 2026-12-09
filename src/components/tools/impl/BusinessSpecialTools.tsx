"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import qrcode from "qrcode-generator";
import { Download } from "lucide-react";

function makeQrSvg(text: string): string {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const margin = 4;
  const total = count + margin * 2;
  const cells: string[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (qr.isDark(row, column)) {
        cells.push(`<rect x="${column + margin}" y="${row + margin}" width="1" height="1"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="256" height="256" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#111111">${cells.join("")}</g></svg>`;
}

function downloadSvg(svg: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function downloadPng(svg: string, fileName: string, reportError: (message: string) => void) {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const image = new Image();
  image.onerror = () => {
    URL.revokeObjectURL(svgUrl);
    reportError("Could not load the generated vector into an image.");
  };
  image.onload = () => {
    const canvas = document.createElement("canvas");
    const size = 1024;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) {
      URL.revokeObjectURL(svgUrl);
      reportError("Could not prepare the PNG canvas.");
      return;
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(image, 0, 0, size, size);
    canvas.toBlob((blob) => {
      URL.revokeObjectURL(svgUrl);
      if (!blob) {
        reportError("Could not encode the QR code as PNG.");
        return;
      }
      const pngUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = pngUrl;
      anchor.download = fileName;
      anchor.click();
      URL.revokeObjectURL(pngUrl);
    }, "image/png");
  };
  image.src = svgUrl;
}

function escapeVCardField(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

export function VCardQrTool() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);

  const contact = useMemo(
    () =>
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${escapeVCardField(name)}`,
        `ORG:${escapeVCardField(organization)}`,
        `TEL;TYPE=WORK,VOICE:${escapeVCardField(phone)}`,
        `EMAIL:${escapeVCardField(email)}`,
        `URL:${escapeVCardField(website)}`,
        "END:VCARD",
      ]
        .filter((line) => !line.endsWith(":"))
        .join("\r\n"),
    [name, phone, email, organization, website],
  );
  const svg = useMemo(() => {
    if (!name.trim() && !phone.trim() && !email.trim()) return null;
    try {
      return makeQrSvg(contact);
    } catch {
      return null;
    }
  }, [contact, name, phone, email]);

  const fields: Array<{
    id: string;
    label: string;
    value: string;
    setValue: (value: string) => void;
  }> = [
    { id: "vcard-name", label: "Full name", value: name, setValue: setName },
    { id: "vcard-phone", label: "Phone", value: phone, setValue: setPhone },
    { id: "vcard-email", label: "Email", value: email, setValue: setEmail },
    { id: "vcard-org", label: "Organization", value: organization, setValue: setOrganization },
    { id: "vcard-website", label: "Website", value: website, setValue: setWebsite },
  ];

  function downloadPngSafely() {
    if (!svg) return;
    setError(null);
    try {
      downloadPng(svg, "spurframe-vcard-qr.png", setError);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the PNG.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-4">
        {fields.map((field) => (
          <label key={field.id} htmlFor={field.id} className="block text-sm font-semibold text-[var(--fg-primary)]">
            {field.label}
            <input
              id={field.id}
              value={field.value}
              onChange={(event) => field.setValue(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4"
            />
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!svg} onClick={() => svg && downloadSvg(svg, "spurframe-vcard-qr.svg")} className="btn-forest inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold disabled:opacity-50">
            <Download size={14} /> Download SVG
          </button>
          <button type="button" disabled={!svg} onClick={downloadPngSafely} className="btn-azure inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold disabled:opacity-50">
            <Download size={14} /> Download PNG
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-[var(--accent-crimson)]">{error}</p>}
      </div>
      <div className="flex min-h-64 items-center justify-center rounded-3xl bg-[var(--bg-soft)] p-6">
        {svg ? (
          <div className="w-full max-w-64" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : name.trim() || phone.trim() || email.trim() ? (
          <p role="alert" className="text-center text-sm text-[var(--accent-crimson)]">
            This contact is too long to fit in a QR code. Shorten the details and try again.
          </p>
        ) : (
          <p className="text-center text-sm text-[var(--fg-muted)]">Enter a name, phone, or email to preview a contact QR code.</p>
        )}
      </div>
    </div>
  );
}

const CODE39_PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
  "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
  "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw",
  C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn",
  G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww",
  O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn",
  S: "nnwnnnwwn", T: "nnnnwnwwn", U: "wwnnnnnnw", V: "nwwnnnnnw",
  W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "$": "nwnwnwnnn",
  "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
};

export function createCode39Svg(rawValue: string): string | null {
  const value = rawValue.toUpperCase();
  if (!value || [...value].some((character) => !CODE39_PATTERNS[character] || character === "*")) {
    return null;
  }
  const encoded = `*${value}*`;
  const narrow = 2;
  const wide = 5;
  const gap = narrow;
  const quiet = 20;
  const barHeight = 90;
  let x = quiet;
  const bars: string[] = [];
  for (const [index, character] of [...encoded].entries()) {
    const pattern = CODE39_PATTERNS[character];
    for (let position = 0; position < pattern.length; position += 1) {
      const width = pattern[position] === "w" ? wide : narrow;
      if (position % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${width}" height="${barHeight}"/>`);
      x += width;
    }
    if (index < encoded.length - 1) x += gap;
  }
  const width = x + quiet;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${barHeight + 30}" width="${width}" height="${barHeight + 30}" role="img"><rect width="${width}" height="${barHeight + 30}" fill="#fff"/><g fill="#111">${bars.join("")}</g><text x="${width / 2}" y="${barHeight + 22}" font-family="monospace" font-size="12" text-anchor="middle">${value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text></svg>`;
}

export function BarcodeGeneratorTool() {
  const [value, setValue] = useState("SPURFRAME-2026");
  const svg = useMemo(() => createCode39Svg(value), [value]);

  return (
    <div className="space-y-5">
      <label htmlFor="barcode-value" className="block text-sm font-semibold text-[var(--fg-primary)]">
        Barcode value
        <input id="barcode-value" value={value} onChange={(event) => setValue(event.target.value)} maxLength={40} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4 font-mono-tech" />
      </label>
      {svg ? (
        <div className="overflow-x-auto rounded-3xl bg-white p-5" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p role="alert" className="rounded-2xl bg-[var(--bg-soft)] p-4 text-sm text-[var(--accent-crimson)]">
          Code 39 accepts A to Z, 0 to 9, spaces, and - . $ / + % only.
        </p>
      )}
      <button type="button" disabled={!svg} onClick={() => svg && downloadSvg(svg, "spurframe-barcode.svg")} className="btn-forest inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold disabled:opacity-50">
        <Download size={14} /> Download barcode SVG
      </button>
    </div>
  );
}

export function SignatureExtractorTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [tolerance, setTolerance] = useState(55);
  const [error, setError] = useState<string | null>(null);
  const imageUrl = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageUrl) return;
    const image = new Image();
    image.onerror = () => setError("Could not read the selected image.");
    image.onload = () => {
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        setError("This browser could not create an image canvas.");
        return;
      }
      context.drawImage(image, 0, 0);
      try {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const background = [
          pixels.data[0],
          pixels.data[1],
          pixels.data[2],
        ];
        for (let index = 0; index < pixels.data.length; index += 4) {
          const distance = Math.hypot(
            pixels.data[index] - background[0],
            pixels.data[index + 1] - background[1],
            pixels.data[index + 2] - background[2],
          );
          if (distance <= tolerance) pixels.data[index + 3] = 0;
        }
        context.putImageData(pixels, 0, 0);
        setError(null);
      } catch {
        setError("Could not process this image. It may exceed browser canvas limits.");
      }
    };
    image.src = imageUrl;
  }, [imageUrl, tolerance]);

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Could not encode the transparent image.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "spurframe-signature.png";
      anchor.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  return (
    <div className="space-y-5">
      <label htmlFor="signature-image" className="block text-sm font-semibold text-[var(--fg-primary)]">
        Signature image
        <input id="signature-image" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="mt-2 block w-full rounded-2xl bg-[var(--bg-soft)] p-3 text-sm" />
      </label>
      <label htmlFor="signature-tolerance" className="block text-sm font-semibold text-[var(--fg-primary)]">
        Background color tolerance: {tolerance}
        <input id="signature-tolerance" type="range" min={0} max={180} value={tolerance} onChange={(event) => setTolerance(Number(event.target.value))} className="mt-3 block w-full" />
      </label>
      <p className="text-xs text-[var(--fg-muted)]">The top-left pixel of the image is treated as its background color. Use a plain, evenly lit background for the cleanest cutout.</p>
      {imageUrl && <div className="spurframe-checkerboard overflow-auto rounded-3xl p-4"><canvas ref={canvasRef} aria-hidden="true" className="mx-auto max-h-96 max-w-full object-contain" /></div>}
      {error && <p role="alert" className="text-sm text-[var(--accent-crimson)]">{error}</p>}
      <button type="button" disabled={!imageUrl} onClick={downloadPng} className="btn-forest inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold disabled:opacity-50">
        <Download size={14} /> Download transparent PNG
      </button>
    </div>
  );
}
