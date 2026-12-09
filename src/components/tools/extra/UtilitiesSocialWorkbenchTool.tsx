"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Dices, Download, Play, Pause, RotateCcw, Wifi } from "lucide-react";
import { amountInWords } from "@/lib/tools/business-calculations";
import {
  computeEanCheckDigit,
  convertTemperature,
  convertUnitValue,
  fromRomanNumeral,
  gcdTwo,
  isPrime,
  safeEvaluateMath,
  splitSocialThread,
  toRomanNumeral,
  UNIT_FACTORS,
  type UnitDomain,
} from "@/lib/tools/utilities-social-utils";

const SOCIAL_PRESETS: Record<string, { w: number; h: number; label: string }> = {
  "social-image-maker": { w: 1200, h: 630, label: "Open Graph 1200x630" },
  "youtube-thumbnail-image": { w: 1280, h: 720, label: "YouTube 1280x720" },
  "social-image-resizer": { w: 1200, h: 675, label: "Feed 1200x675" },
  "instagram-post-image": { w: 1080, h: 1080, label: "IG Square 1080x1080" },
  "instagram-story-image": { w: 1080, h: 1920, label: "IG Story 1080x1920" },
  "x-post-image": { w: 1200, h: 675, label: "X Card 1200x675" },
  "x-header-image": { w: 1500, h: 500, label: "X Header 1500x500" },
  "linkedin-post-image": { w: 1200, h: 627, label: "LinkedIn 1200x627" },
  "linkedin-banner-image": { w: 1584, h: 396, label: "LinkedIn Banner 1584x396" },
  "youtube-banner-image": { w: 2560, h: 1440, label: "YT Banner 2560x1440" },
  "profile-picture-maker": { w: 800, h: 800, label: "Avatar 800x800" },
  "add-caption": { w: 1200, h: 800, label: "Captioned Frame 1200x800" },
};

const NAMES_BANK = ["Aria", "Mateo", "Nadia", "Liam", "Sora", "Devon", "Freya", "Kenji", "Camille", "Tariq"];

export function UtilitiesSocialWorkbenchTool({ slug }: { slug: string }) {
  const [valA, setValA] = useState(100);
  const [valB, setValB] = useState(25);
  const [valC, setValC] = useState(12);
  const [unitDomain, setUnitDomain] = useState<UnitDomain>(() =>
    slug === "weight-converter" ? "weight" : slug === "speed-converter" ? "speed" : slug === "area-converter" ? "area" : slug === "volume-converter" ? "volume" : slug === "bytes-converter" ? "bytes" : "length",
  );
  const [fromUnit, setFromUnit] = useState(() => Object.keys(UNIT_FACTORS[unitDomain])[0]);
  const [toUnit, setToUnit] = useState(() => Object.keys(UNIT_FACTORS[unitDomain])[1] || Object.keys(UNIT_FACTORS[unitDomain])[0]);
  const [tempFrom, setTempFrom] = useState<"C" | "F" | "K">("C");
  const [tempTo, setTempTo] = useState<"C" | "F" | "K">("F");

  // Sci calc / Roman / Barcode / Wifi QR / Timer / Clock
  const [mathExpr, setMathExpr] = useState("(12 + 34) * sqrt(16)");
  const [romanStr, setRomanStr] = useState("2026");
  const [digits12, setDigits12] = useState("590123412345");
  const [wifiSsid, setWifiSsid] = useState("SPURFRAME_Studio");
  const [wifiPass, setWifiPass] = useState("kinetic-local-4k");
  const [qrSvg, setQrSvg] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [timerSec, setTimerSec] = useState(slug === "pomodoro-timer" ? 1500 : slug === "stopwatch" ? 0 : 120);
  const [timerRunning, setTimerRunning] = useState(false);

  // Social artboard & text
  const [socialHeadline, setSocialHeadline] = useState("SPURFRAME Local Studio");
  const [socialSub, setSocialSub] = useState("Zero uploads · Fast browser workflows");
  const [socialBg, setSocialBg] = useState("#0A291C");
  const [socialInk, setSocialInk] = useState("#C8FA46");
  const socialCanvasRef = useRef<HTMLCanvasElement>(null);
  const [socialText, setSocialText] = useState(
    "Launching a privacy-first browser studio today.\nAll image, PDF, CSV, JSON, and audio pipelines execute inside your own device memory without cloud queues.\n#privacy #webdev #design",
  );
  const [randResult, setRandResult] = useState("Roll or generate to inspect output.");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (slug !== "world-clock" && slug !== "timezone-converter" && slug !== "iso-8601-formatter" && slug !== "relative-time") return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [slug]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => (slug === "stopwatch" ? prev + 1 : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, slug]);

  useEffect(() => {
    if (slug !== "wifi-qr") return;
    void import("qrcode-generator").then(({ default: qrcode }) => {
      const payload = `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`;
      const qr = qrcode(0, "M");
      qr.addData(payload);
      qr.make();
      setQrSvg(qr.createSvgTag(6, 4));
    });
  }, [slug, wifiSsid, wifiPass]);

  useEffect(() => {
    const preset = SOCIAL_PRESETS[slug];
    if (!preset) return;
    const c = socialCanvasRef.current;
    if (!c) return;
    c.width = preset.w;
    c.height = preset.h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = socialBg;
    ctx.fillRect(0, 0, preset.w, preset.h);
    ctx.fillStyle = socialInk;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(preset.w * 0.82, preset.h * 0.25, Math.min(preset.w, preset.h) * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = `bold ${Math.round(preset.h * 0.11)}px sans-serif`;
    ctx.fillText(socialHeadline.slice(0, 32), Math.round(preset.w * 0.08), Math.round(preset.h * 0.48));
    ctx.fillStyle = "#FAF9F6";
    ctx.font = `500 ${Math.round(preset.h * 0.05)}px sans-serif`;
    ctx.fillText(socialSub.slice(0, 56), Math.round(preset.w * 0.08), Math.round(preset.h * 0.6));
  }, [slug, socialHeadline, socialSub, socialBg, socialInk]);

  async function copy(val: string) {
    await navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // 1. Social Canvas Image Makers
  if (SOCIAL_PRESETS[slug]) {
    const preset = SOCIAL_PRESETS[slug];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input value={socialHeadline} onChange={(e) => setSocialHeadline(e.target.value)} aria-label="Headline" className="min-w-[180px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold" />
          <input value={socialSub} onChange={(e) => setSocialSub(e.target.value)} aria-label="Subheadline" className="min-w-[180px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <input type="color" value={socialBg} onChange={(e) => setSocialBg(e.target.value)} aria-label="Background fill" />
          <input type="color" value={socialInk} onChange={(e) => setSocialInk(e.target.value)} aria-label="Accent ink" />
          <button
            type="button"
            onClick={() => {
              socialCanvasRef.current?.toBlob((b) => {
                if (!b) return;
                const url = URL.createObjectURL(b);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${slug}.png`;
                a.click();
                URL.revokeObjectURL(url);
              });
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Download size={14} /> <span>Export {preset.label} PNG</span>
          </button>
        </div>
        <canvas ref={socialCanvasRef} aria-label="Social image preview canvas" className="max-h-[420px] w-full rounded-3xl object-contain bg-[var(--bg-soft)]" />
      </div>
    );
  }

  // 2. Social Text Tools
  if (["social-character-counter", "thread-splitter", "caption-formatter", "line-break-formatter", "hashtag-formatter"].includes(slug)) {
    let out = socialText.trim();
    if (slug === "thread-splitter") {
      out = splitSocialThread(socialText, 260).join("\n\n");
    } else if (slug === "hashtag-formatter") {
      out = socialText
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((t) => `#${t.replace(/^#/, "").replace(/[^a-zA-Z0-9_]/g, "")}`)
        .join(" ");
    } else if (slug === "line-break-formatter") {
      out = socialText.replace(/\n/g, "\n\u2063\n");
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tech text-xs font-bold">Characters: {socialText.length} / X: 280 / LinkedIn: 3000</span>
          <button type="button" onClick={() => void copy(out)} className="btn-forest rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? "Copied" : "Copy output"}
          </button>
        </div>
        <textarea rows={6} value={socialText} onChange={(e) => setSocialText(e.target.value)} aria-label="Social post draft" className="w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm" />
        <pre className="whitespace-pre-wrap rounded-3xl bg-[var(--bg-soft)] p-5 text-xs">{out}</pre>
      </div>
    );
  }

  // 3. Wi-Fi QR Generator
  if (slug === "wifi-qr") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="Network SSID" className="flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Wi-Fi Password" className="flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
        </div>
        <div className="flex items-center gap-4 rounded-3xl bg-[var(--bg-soft)] p-6">
          <div className="rounded-2xl bg-white p-3" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <div className="text-xs">
            <Wifi size={18} className="mb-1 text-[var(--fg-primary)]" />
            <p className="font-semibold">SSID: {wifiSsid}</p>
            <p className="text-[var(--fg-muted)]">Encoded directly in client browser memory.</p>
          </div>
        </div>
      </div>
    );
  }

  // 4. Timers & Stopwatch & World Clocks
  if (["countdown-timer", "pomodoro-timer", "stopwatch", "timer"].includes(slug)) {
    const mins = String(Math.floor(timerSec / 60)).padStart(2, "0");
    const secs = String(timerSec % 60).padStart(2, "0");
    return (
      <div className="space-y-5 rounded-3xl bg-[var(--bg-forest)] p-8 text-center text-[var(--fg-on-forest)]">
        <p className="font-mono-tech text-6xl font-extrabold text-[var(--accent-lime)]">{mins}:{secs}</p>
        <div className="flex justify-center gap-3">
          <button type="button" onClick={() => setTimerRunning((r) => !r)} className="btn-lime inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold">
            {timerRunning ? <Pause size={14} /> : <Play size={14} />}
            <span>{timerRunning ? "Pause" : "Start"}</span>
          </button>
          <button type="button" onClick={() => { setTimerRunning(false); setTimerSec(slug === "pomodoro-timer" ? 1500 : slug === "stopwatch" ? 0 : 120); }} className="rounded-full border border-[var(--border-forest-subtle)] px-5 py-2.5 text-xs font-semibold">
            <RotateCcw size={14} className="mr-1 inline" /> Reset
          </button>
        </div>
      </div>
    );
  }

  if (["world-clock", "timezone-converter", "iso-8601-formatter", "relative-time"].includes(slug)) {
    const d = new Date(nowMs);
    const zones = ["UTC", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Tokyo", "Asia/Kolkata"];
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {zones.map((tz) => (
          <div key={tz} className="rounded-3xl bg-[var(--bg-soft)] p-5">
            <p className="text-xs font-semibold text-[var(--fg-muted)]">{tz}</p>
            <p className="font-mono-tech mt-1 text-xl font-bold text-[var(--fg-primary)]">
              {new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(d)}
            </p>
          </div>
        ))}
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5 sm:col-span-2 lg:col-span-3">
          <p className="font-mono-tech text-xs">ISO-8601: {d.toISOString()}</p>
        </div>
      </div>
    );
  }

  // 5. Randomizers (Dice, Number, Color, Name, Picker)
  if (["random-number", "random-picker", "random-color", "random-name", "dice-roller"].includes(slug)) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            const arr = new Uint32Array(2);
            crypto.getRandomValues(arr);
            if (slug === "dice-roller") setRandResult(`Rolled D6: ${(arr[0] % 6) + 1} and ${(arr[1] % 6) + 1}`);
            else if (slug === "random-color") setRandResult(`#${(arr[0] & 0xffffff).toString(16).padStart(6, "0").toUpperCase()}`);
            else if (slug === "random-name") setRandResult(NAMES_BANK[arr[0] % NAMES_BANK.length]);
            else setRandResult(String((arr[0] % Math.max(2, valA)) + 1));
          }}
          className="btn-forest inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <Dices size={15} /> <span>Generate</span>
        </button>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-6 font-mono-tech text-2xl font-bold text-[var(--fg-primary)]">{randResult}</div>
      </div>
    );
  }

  // 6. Scientific Calc, EAN/UPC Barcode, Roman Numerals, QR Scanner check
  if (slug === "scientific-calculator" || slug === "scientific-calculator-pro") {
    let evalResult = "";
    try { evalResult = String(safeEvaluateMath(mathExpr)); } catch (err) { evalResult = err instanceof Error ? err.message : "Error"; }
    return (
      <div className="space-y-4">
        <input value={mathExpr} onChange={(e) => setMathExpr(e.target.value)} aria-label="Math expression" className="font-mono-tech w-full rounded-full bg-[var(--bg-soft)] px-5 py-3 text-sm" />
        <div className="rounded-3xl bg-[var(--bg-soft)] p-6 font-mono-tech text-2xl font-bold text-[var(--fg-primary)]">= {evalResult}</div>
      </div>
    );
  }

  if (slug === "ean-barcode" || slug === "upc-barcode") {
    const code = computeEanCheckDigit(digits12);
    return (
      <div className="space-y-4">
        <input value={digits12} onChange={(e) => setDigits12(e.target.value)} aria-label="Barcode digits" className="font-mono-tech w-full rounded-full bg-[var(--bg-soft)] px-5 py-3 text-sm" />
        <div className="rounded-3xl bg-white p-6 text-center text-[var(--bg-forest)]">
          <svg viewBox="0 0 260 80" aria-label="EAN barcode vector graphic" className="mx-auto h-24 w-64">
            {Array.from(code).map((digit, i) => (
              <rect key={i} x={14 + i * 18} y={6} width={((Number(digit) % 3) + 1) * 3} height={54} fill="#0A291C" />
            ))}
          </svg>
          <p className="font-mono-tech text-sm font-bold">{code}</p>
        </div>
      </div>
    );
  }

  // 7. Unit, Temp, Math, Financial, Health Calculators
  const factorKeys = Object.keys(UNIT_FACTORS[unitDomain]);
  let headlineResult = "";
  if (slug === "temperature-converter") {
    headlineResult = `${valA} deg ${tempFrom} = ${convertTemperature(valA, tempFrom, tempTo).toFixed(2)} deg ${tempTo}`;
  } else if (slug.endsWith("-converter") && slug !== "number-base-converter") {
    headlineResult = `${valA} ${fromUnit} = ${convertUnitValue(unitDomain, valA, fromUnit, toUnit).toFixed(4)} ${toUnit}`;
  } else if (slug === "roman-numerals") {
    headlineResult = /^\d+$/.test(romanStr.trim()) ? toRomanNumeral(Number(romanStr)) : String(fromRomanNumeral(romanStr));
  } else if (slug === "number-to-words") {
    headlineResult = amountInWords(valA) ?? "Enter a valid number.";
  } else if (slug === "prime-checker") {
    const p = isPrime(valA);
    headlineResult = `${valA}: ${p.prime ? "Prime" : "Composite"} | Factors: ${p.factors.join(" x ") || "none"}`;
  } else if (slug === "gcd-lcm") {
    const g = gcdTwo(valA, valB);
    headlineResult = `GCD(${valA}, ${valB}) = ${g} | LCM = ${Math.round(Math.abs(valA * valB) / g)}`;
  } else if (slug === "bmi-calculator") {
    const hMeters = Math.max(0.5, valB / 100);
    headlineResult = `BMI: ${(valA / (hMeters * hMeters)).toFixed(1)} kg/m2 (Weight ${valA}kg, Height ${valB}cm)`;
  } else if (slug === "loan-calculator" || slug === "emi-calculator") {
    const r = valB / 100 / 12;
    const n = Math.max(1, valC * 12);
    const emi = r > 0 ? (valA * r * (1 + r) ** n) / ((1 + r) ** n - 1) : valA / n;
    headlineResult = `Monthly payment: $${emi.toFixed(2)} over ${n} months`;
  } else {
    headlineResult = `Result: ${((valA * valB) / 100).toFixed(2)} (A=${valA}, B=${valB}, C=${valC})`;
  }

  return (
    <div className="space-y-5">
      {slug === "roman-numerals" ? (
        <input value={romanStr} onChange={(e) => setRomanStr(e.target.value)} aria-label="Roman numeral or integer" className="font-mono-tech w-full rounded-full bg-[var(--bg-soft)] px-5 py-3 text-sm" />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
            Value / Principal / Weight
            <input type="number" value={valA} onChange={(e) => setValA(Number(e.target.value))} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
          </label>
          <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
            Rate / Value B / Height (cm)
            <input type="number" value={valB} onChange={(e) => setValB(Number(e.target.value))} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
          </label>
          <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
            Term / Years / C
            <input type="number" value={valC} onChange={(e) => setValC(Number(e.target.value))} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
          </label>
        </div>
      )}

      {slug === "unit-converter" && (
        <div className="flex flex-wrap gap-2">
          {(Object.keys(UNIT_FACTORS) as UnitDomain[]).map((d) => (
            <button key={d} type="button" onClick={() => { setUnitDomain(d); const ks = Object.keys(UNIT_FACTORS[d]); setFromUnit(ks[0]); setToUnit(ks[1] || ks[0]); }} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${unitDomain === d ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
              {d}
            </button>
          ))}
        </div>
      )}

      {slug.endsWith("-converter") && slug !== "temperature-converter" && (
        <div className="flex flex-wrap gap-3">
          <select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {factorKeys.map((u) => <option key={u}>{u}</option>)}
          </select>
          <select value={toUnit} onChange={(e) => setToUnit(e.target.value)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {factorKeys.map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
      )}

      {slug === "temperature-converter" && (
        <div className="flex flex-wrap gap-3">
          <select value={tempFrom} onChange={(e) => setTempFrom(e.target.value as "C" | "F" | "K")} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {(["C", "F", "K"] as const).map((u) => <option key={u}>{u}</option>)}
          </select>
          <select value={tempTo} onChange={(e) => setTempTo(e.target.value as "C" | "F" | "K")} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {(["C", "F", "K"] as const).map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-3xl bg-[var(--bg-soft)] p-5">
        <p className="font-mono-tech text-base font-bold text-[var(--fg-primary)]">{headlineResult}</p>
        <button type="button" onClick={() => void copy(headlineResult)} className="btn-forest inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
          {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}
