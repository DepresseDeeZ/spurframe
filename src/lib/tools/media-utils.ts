/**
 * Client-side PCM WAV encoding, audio DSP transforms, and Web Audio synthesis helpers.
 */

export function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuf);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuf], { type: "audio/wav" });
}

export type AudioTransformMode =
  | "trim"
  | "volume"
  | "fade"
  | "normalize"
  | "reverse"
  | "mono"
  | "silence"
  | "speed";

export async function transformAudioBuffer(
  source: AudioBuffer,
  mode: AudioTransformMode,
  opts: { trimStartSec?: number; trimEndSec?: number; gain?: number; speed?: number },
): Promise<AudioBuffer> {
  const sr = source.sampleRate;
  const chCount = mode === "mono" ? 1 : source.numberOfChannels;

  let startSample = 0;
  let endSample = source.length;
  if (mode === "trim") {
    startSample = Math.max(0, Math.min(source.length - 1, Math.floor((opts.trimStartSec ?? 0) * sr)));
    endSample = Math.max(startSample + 1, Math.min(source.length, Math.floor((opts.trimEndSec ?? source.duration) * sr)));
  } else if (mode === "silence") {
    const ch0 = source.getChannelData(0);
    while (startSample < source.length - 1 && Math.abs(ch0[startSample]) < 0.01) startSample++;
    while (endSample > startSample + 1 && Math.abs(ch0[endSample - 1]) < 0.01) endSample--;
  }

  const sliceLen = Math.max(1, endSample - startSample);
  const speed = mode === "speed" ? Math.max(0.25, Math.min(4, opts.speed ?? 1.25)) : 1;
  const outLen = Math.max(1, Math.floor(sliceLen / speed));
  const ctx = new OfflineAudioContext(chCount, outLen, sr);
  const out = ctx.createBuffer(chCount, outLen, sr);

  let peak = 0;
  if (mode === "normalize") {
    for (let ch = 0; ch < chCount; ch++) {
      const data = source.getChannelData(ch);
      for (let i = startSample; i < endSample; i++) {
        const a = Math.abs(data[i]);
        if (a > peak) peak = a;
      }
    }
  }
  const normScale = peak > 0.0001 ? 0.95 / peak : 1;
  const gainScale = mode === "volume" ? opts.gain ?? 1.5 : mode === "normalize" ? normScale : 1;
  const fadeSamples = Math.min(Math.floor(outLen / 3), Math.floor(sr * 1.2));

  for (let ch = 0; ch < chCount; ch++) {
    const dst = out.getChannelData(ch);
    for (let i = 0; i < outLen; i++) {
      const srcOffset = startSample + Math.min(sliceLen - 1, Math.floor(i * speed));
      const readIdx = mode === "reverse" ? endSample - 1 - (srcOffset - startSample) : srcOffset;
      let val = 0;
      if (mode === "mono" && source.numberOfChannels > 1) {
        for (let c = 0; c < source.numberOfChannels; c++) {
          val += source.getChannelData(c)[readIdx];
        }
        val /= source.numberOfChannels;
      } else {
        val = source.getChannelData(ch)[readIdx];
      }
      if (mode === "fade") {
        const envIn = i < fadeSamples ? i / fadeSamples : 1;
        const envOut = outLen - i < fadeSamples ? (outLen - i) / fadeSamples : 1;
        val *= Math.min(envIn, envOut);
      }
      dst[i] = Math.max(-1, Math.min(1, val * gainScale));
    }
  }
  return out;
}

export function fillWhiteNoiseSamples(data: Float32Array) {
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
}

export const DTMF_FREQS: Record<string, [number, number]> = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477],
  "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477],
  "*": [941, 1209], "0": [941, 1336], "#": [941, 1477],
};
