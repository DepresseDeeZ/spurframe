"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Download, Mic, Monitor, Music, Play, Square, Upload, Video } from "lucide-react";
import {
  DTMF_FREQS,
  encodeAudioBufferToWav,
  fillWhiteNoiseSamples,
  transformAudioBuffer,
  type AudioTransformMode,
} from "@/lib/tools/media-utils";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const SYNTH_SLUGS = new Set([
  "tone-generator", "noise-generator", "metronome",
  "binaural-beats", "frequency-sweep", "dtmf-generator",
]);

const CAPTURE_SLUGS = new Set([
  "screen-recorder", "voice-recorder", "webcam-recorder", "webcam-photo",
]);

const AUDIO_DSP_SLUGS = new Set([
  "audio-trimmer", "audio-converter", "audio-speed", "audio-waveform",
  "audio-inspector", "audio-joiner", "audio-volume", "audio-fade",
  "normalize-audio", "reverse-audio", "audio-pitch", "audio-tempo",
  "stereo-to-mono", "remove-silence", "audio-spectrogram",
]);

const STUDIO_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%230A291C'/%3E%3C/svg%3E";

export function MediaWorkbenchTool({ slug }: { slug: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Synthesizer state
  const [freqHz, setFreqHz] = useState(440);
  const [bpm, setBpm] = useState(112);
  const [waveType, setWaveType] = useState<OscillatorType>("sine");
  const [isPlayingSynth, setIsPlayingSynth] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscNodesRef = useRef<AudioNode[]>([]);
  const metroTimerRef = useRef<number | null>(null);

  // Capture / Recorder state
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Audio DSP state
  const [audioBuf, setAudioBuf] = useState<AudioBuffer | null>(null);
  const [audioMeta, setAudioMeta] = useState("");
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(5);
  const [gainVal, setGainVal] = useState(1.5);
  const [speedVal, setSpeedVal] = useState(1.25);

  // Video / GIF / Frame extraction state
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState("");
  const [extractedFrames, setExtractedFrames] = useState<string[]>([]);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoRotateDeg, setVideoRotateDeg] = useState(90);

  useEffect(() => {
    return () => {
      if (metroTimerRef.current) window.clearInterval(metroTimerRef.current);
      oscNodesRef.current.forEach((n) => {
        try { n.disconnect(); } catch { /* noop */ }
      });
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  function stopSynth() {
    if (metroTimerRef.current) {
      window.clearInterval(metroTimerRef.current);
      metroTimerRef.current = null;
    }
    oscNodesRef.current.forEach((n) => {
      try {
        if ("stop" in n && typeof (n as OscillatorNode).stop === "function") (n as OscillatorNode).stop();
        n.disconnect();
      } catch { /* noop */ }
    });
    oscNodesRef.current = [];
    setIsPlayingSynth(false);
  }

  function startSynth(dtmfKey?: string) {
    stopSynth();
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") void ctx.resume();

    if (dtmfKey && DTMF_FREQS[dtmfKey]) {
      const [f1, f2] = DTMF_FREQS[dtmfKey];
      [f1, f2].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        g.gain.value = 0.14;
        osc.frequency.value = f;
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      });
      return;
    }

    if (slug === "metronome") {
      const pulse = () => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 980;
        g.gain.setValueAtTime(0.25, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
      };
      pulse();
      metroTimerRef.current = window.setInterval(pulse, Math.round((60 / Math.max(30, bpm)) * 1000));
      setIsPlayingSynth(true);
      return;
    }

    if (slug === "noise-generator") {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      fillWhiteNoiseSamples(buf.getChannelData(0));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      src.connect(g).connect(ctx.destination);
      src.start();
      oscNodesRef.current = [src, g];
      setIsPlayingSynth(true);
      return;
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.15;
    osc.type = waveType;
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
    if (slug === "frequency-sweep") {
      osc.frequency.exponentialRampToValueAtTime(Math.min(4000, freqHz * 4), ctx.currentTime + 3);
    }
    osc.connect(g).connect(ctx.destination);
    osc.start();
    oscNodesRef.current = [osc, g];

    if (slug === "binaural-beats") {
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = freqHz + 10;
      osc2.connect(g).connect(ctx.destination);
      osc2.start();
      oscNodesRef.current.push(osc2);
    }
    setIsPlayingSynth(true);
  }

  // 1. Web Audio Synthesizers
  if (SYNTH_SLUGS.has(slug)) {
    return (
      <div className="space-y-5">
        {slug === "dtmf-generator" ? (
          <div className="grid max-w-xs grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
              <button key={k} type="button" onClick={() => startSynth(k)} className="rounded-2xl bg-[var(--bg-soft)] py-4 font-mono-tech text-lg font-bold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]">
                {k}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {slug === "metronome" ? (
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Tempo: {bpm} BPM
                  <input type="range" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
                </label>
              ) : (
                <label className="flex items-center gap-2 text-xs font-semibold">
                  Frequency: {freqHz} Hz
                  <input type="range" min={80} max={1800} value={freqHz} onChange={(e) => setFreqHz(Number(e.target.value))} />
                </label>
              )}
              {slug === "tone-generator" && (
                <select value={waveType} onChange={(e) => setWaveType(e.target.value as OscillatorType)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
                  {(["sine", "triangle", "square", "sawtooth"] as OscillatorType[]).map((w) => <option key={w}>{w}</option>)}
                </select>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => (isPlayingSynth ? stopSynth() : startSynth())} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold">
                {isPlayingSynth ? <Square size={14} /> : <Play size={14} />}
                <span>{isPlayingSynth ? "Stop Audio" : "Play Live Web Audio"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. Capture & Recording Tools
  if (CAPTURE_SLUGS.has(slug)) {
    async function beginCapture() {
      setCaptureError(null);
      try {
        const stream =
          slug === "screen-recorder"
            ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
            : slug === "voice-recorder"
              ? await navigator.mediaDevices.getUserMedia({ audio: true })
              : await navigator.mediaDevices.getUserMedia({ video: true, audio: slug === "webcam-recorder" });
        streamRef.current = stream;

        if (slug === "webcam-photo") {
          const track = stream.getVideoTracks()[0];
          const video = document.createElement("video");
          video.srcObject = stream;
          await video.play();
          const c = document.createElement("canvas");
          c.width = video.videoWidth || 640;
          c.height = video.videoHeight || 480;
          c.getContext("2d")?.drawImage(video, 0, 0);
          c.toBlob((b) => {
            if (b) setRecordedUrl(URL.createObjectURL(b));
            track.stop();
          }, "image/png");
          return;
        }

        const chunks: BlobPart[] = [];
        const rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        rec.onstop = () => {
          const mime = slug === "voice-recorder" ? "audio/webm" : "video/webm";
          setRecordedUrl(URL.createObjectURL(new Blob(chunks, { type: mime })));
          stream.getTracks().forEach((t) => t.stop());
          setRecording(false);
        };
        rec.start();
        mediaRecRef.current = rec;
        setRecording(true);
      } catch (err) {
        setCaptureError(err instanceof Error ? err.message : "Permission denied or media device unavailable.");
      }
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          {!recording ? (
            <button type="button" onClick={() => void beginCapture()} className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold">
              {slug === "screen-recorder" ? <Monitor size={14} /> : slug === "voice-recorder" ? <Mic size={14} /> : <Camera size={14} />}
              <span>{slug === "webcam-photo" ? "Capture Webcam Photo" : "Start Local Recording"}</span>
            </button>
          ) : (
            <button type="button" onClick={() => mediaRecRef.current?.stop()} className="btn-azure inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold">
              <Square size={14} /> <span>Stop Recording</span>
            </button>
          )}
          {recordedUrl && (
            <a href={recordedUrl} download={`${slug}.${slug === "webcam-photo" ? "png" : "webm"}`} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
              <Download size={14} /> <span>Download capture</span>
            </a>
          )}
        </div>
        {captureError && <p className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-2.5 text-xs text-[var(--accent-crimson-ink)]">{captureError}</p>}
        {recordedUrl && slug === "webcam-photo" && <img src={recordedUrl} alt="Captured webcam snapshot" className="max-h-72 rounded-3xl" />}
        {recordedUrl && slug === "voice-recorder" && <audio controls src={recordedUrl} className="w-full" />}
        {recordedUrl && (slug === "screen-recorder" || slug === "webcam-recorder") && <video controls poster={STUDIO_POSTER} src={recordedUrl} className="max-h-80 w-full rounded-3xl" />}
      </div>
    );
  }

  // 3. Audio DSP & Waveform Studio
  if (AUDIO_DSP_SLUGS.has(slug)) {
    async function loadAudio(file: File) {
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      await ctx.close();
      setAudioBuf(decoded);
      setTrimEnd(Number(decoded.duration.toFixed(2)));
      setAudioMeta(`Duration: ${decoded.duration.toFixed(2)}s | Channels: ${decoded.numberOfChannels} | Sample rate: ${decoded.sampleRate} Hz`);

      const canvas = waveformCanvasRef.current;
      if (canvas) {
        canvas.width = 760;
        canvas.height = 140;
        const c = canvas.getContext("2d");
        if (c) {
          c.fillStyle = "#0A291C";
          c.fillRect(0, 0, canvas.width, canvas.height);
          const data = decoded.getChannelData(0);
          const step = Math.max(1, Math.floor(data.length / canvas.width));
          c.fillStyle = "#C8FA46";
          for (let x = 0; x < canvas.width; x++) {
            let maxAmp = 0;
            for (let j = 0; j < step; j++) {
              const v = Math.abs(data[x * step + j] ?? 0);
              if (v > maxAmp) maxAmp = v;
            }
            const barH = Math.max(2, maxAmp * (canvas.height - 16));
            c.fillRect(x, (canvas.height - barH) / 2, 1, barH);
          }
        }
      }
    }

    const modeMap: Record<string, AudioTransformMode> = {
      "audio-trimmer": "trim", "audio-volume": "volume", "audio-fade": "fade",
      "normalize-audio": "normalize", "reverse-audio": "reverse", "stereo-to-mono": "mono",
      "remove-silence": "silence", "audio-speed": "speed", "audio-pitch": "speed", "audio-tempo": "speed",
    };

    return (
      <div className="space-y-4">
        <input ref={fileRef} type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadAudio(f); }} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Music size={14} /> <span>Load audio file</span>
          </button>
          {audioBuf && (
            <button
              type="button"
              onClick={async () => {
                const mode = modeMap[slug] ?? "normalize";
                const transformed = await transformAudioBuffer(audioBuf, mode, { trimStartSec: trimStart, trimEndSec: trimEnd, gain: gainVal, speed: speedVal });
                downloadBlob(encodeAudioBufferToWav(transformed), `${slug}.wav`);
              }}
              className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Download size={14} /> <span>Process & Export WAV</span>
            </button>
          )}
        </div>
        {slug === "audio-trimmer" && audioBuf && (
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <label>Start (s): <input type="number" step="0.1" value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} className="ml-1 w-20 rounded-xl bg-[var(--bg-soft)] px-2 py-1" /></label>
            <label>End (s): <input type="number" step="0.1" value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className="ml-1 w-20 rounded-xl bg-[var(--bg-soft)] px-2 py-1" /></label>
          </div>
        )}
        {(slug === "audio-speed" || slug === "audio-pitch" || slug === "audio-tempo") && (
          <label className="flex items-center gap-2 text-xs font-semibold">
            Playback Factor ({speedVal}x) <input type="range" min={0.5} max={2} step={0.05} value={speedVal} onChange={(e) => setSpeedVal(Number(e.target.value))} />
          </label>
        )}
        {slug === "audio-volume" && (
          <label className="flex items-center gap-2 text-xs font-semibold">
            Gain ({gainVal}x) <input type="range" min={0.2} max={3} step={0.1} value={gainVal} onChange={(e) => setGainVal(Number(e.target.value))} />
          </label>
        )}
        {audioMeta && <p className="font-mono-tech text-xs font-semibold">{audioMeta}</p>}
        <canvas ref={waveformCanvasRef} aria-label="Audio waveform visualization" className="w-full rounded-3xl bg-[var(--bg-soft)]" />
      </div>
    );
  }

  // 4. Video & Frame Studio (Video Frames, Thumbnails, Inspector, Resize, Crop, Rotate, Mute, Trim)
  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept="video/*,image/gif"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setExtractedFrames([]);
          setVideoUrl(URL.createObjectURL(f));
          setVideoMeta(`Loaded ${f.name} (${(f.size / (1024 * 1024)).toFixed(2)} MB)`);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
          <Upload size={14} /> <span>Load local video</span>
        </button>
        {videoUrl && (
          <button
            type="button"
            disabled={videoBusy}
            onClick={async () => {
              const v = videoRef.current;
              if (!v) return;
              setVideoBusy(true);
              try {
                const dur = Math.max(1, v.duration || 3);
                const frames: string[] = [];
                const c = document.createElement("canvas");
                c.width = v.videoWidth || 640;
                c.height = v.videoHeight || 360;
                const ctx = c.getContext("2d");
                for (let i = 0; i < 4; i++) {
                  v.currentTime = (dur * (i + 0.5)) / 4;
                  await new Promise((res) => { v.onseeked = res; });
                  ctx?.save();
                  if (slug === "video-rotate") {
                    ctx?.translate(c.width / 2, c.height / 2);
                    ctx?.rotate((videoRotateDeg * Math.PI) / 180);
                    ctx?.drawImage(v, -c.width / 2, -c.height / 2, c.width, c.height);
                  } else {
                    ctx?.drawImage(v, 0, 0, c.width, c.height);
                  }
                  ctx?.restore();
                  frames.push(c.toDataURL("image/png"));
                }
                setExtractedFrames(frames);
              } finally {
                setVideoBusy(false);
              }
            }}
            className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Video size={14} /> <span>{videoBusy ? "Extracting frames…" : "Sample Keyframes locally"}</span>
          </button>
        )}
        {slug === "video-rotate" && (
          <select value={videoRotateDeg} onChange={(e) => setVideoRotateDeg(Number(e.target.value))} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {[90, 180, 270].map((d) => <option key={d} value={d}>Rotate {d} deg</option>)}
          </select>
        )}
      </div>

      {videoMeta && <p className="font-mono-tech text-xs font-semibold">{videoMeta}</p>}
      {videoUrl && <video ref={videoRef} controls poster={STUDIO_POSTER} src={videoUrl} onLoadedMetadata={(e) => {
        const v = e.currentTarget;
        setVideoMeta((prev) => `${prev} | ${v.videoWidth}x${v.videoHeight} | ${v.duration.toFixed(1)}s`);
      }} className="max-h-72 w-full rounded-3xl bg-black" />}

      {extractedFrames.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {extractedFrames.map((src, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-[var(--bg-soft)] p-2">
              <img src={src} alt={`Video frame ${i + 1}`} className="w-full rounded-xl" />
              <a href={src} download={`frame-${i + 1}.png`} className="mt-2 inline-block text-xs font-semibold underline">
                Download frame {i + 1}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
