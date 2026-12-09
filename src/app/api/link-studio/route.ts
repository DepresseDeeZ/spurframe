import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface MediaFormat {
  id: string;
  label: string;
  quality: string;
  ext: string;
  type: "video" | "audio";
  url: string;
  size?: string;
}

function normalizeQualityBucket(rawQuality: string): string | null {
  const quality = rawQuality.toLowerCase();
  if (quality.includes("2160") || quality.includes("4k")) return "4K";
  if (quality.includes("1440")) return "1440p";
  if (quality.includes("1080")) return "1080p";
  if (quality.includes("720")) return "720p";
  if (quality.includes("480")) return "480p";
  return null;
}

function detectSource(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) return "Facebook";
  if (lower.includes("x.com") || lower.includes("twitter.com")) return "X (Twitter)";
  if (lower.includes("reddit.com")) return "Reddit";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "Video Link";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";

    if (!url) {
      return NextResponse.json({ error: "Please paste a valid video URL." }, { status: 400 });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json({ error: "Please paste a valid video URL." }, { status: 400 });
    }
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return NextResponse.json({ error: "Only HTTP and HTTPS video links are supported." }, { status: 400 });
    }

    const apiKey = process.env.RAPIDAPI_KEY;
    const apiHost = process.env.RAPIDAPI_HOST || "social-download-all-in-one.p.rapidapi.com";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Server configuration missing RAPIDAPI_KEY. Add it in your hosting provider's environment variables." },
        { status: 500 },
      );
    }

    const upstreamRes = await fetch(`https://${apiHost}/v1/social/autolink`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": apiHost,
      },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!upstreamRes.ok) {
      const text = await upstreamRes.text();
      return NextResponse.json(
        { error: `Failed to fetch video info (${upstreamRes.status}): ${text.slice(0, 140)}` },
        { status: 502 },
      );
    }

    const data = (await upstreamRes.json()) as {
      error?: string;
      message?: string;
      medias?: Record<string, unknown>[];
      title?: string;
      thumbnail?: string;
      duration?: string | number;
      source?: string;
    };

    if (data.error || !Array.isArray(data.medias)) {
      return NextResponse.json(
        { error: data.message || "Could not extract downloadable streams from this link." },
        { status: 422 },
      );
    }

    const validMedias = data.medias.filter(
      (media) => typeof media.url === "string" && media.url.length > 0,
    );
    const videoByQuality = new Map<string, MediaFormat>();

    for (const media of validMedias) {
      const rawQuality = String(media.quality || media.resolution || "");
      const ext = String(media.extension || media.ext || "mp4").toLowerCase();
      const isAudio =
        media.type === "audio" ||
        ext === "mp3" ||
        ext === "m4a" ||
        ext === "opus" ||
        rawQuality.toLowerCase().includes("audio");
      if (isAudio) continue;

      const bucket = normalizeQualityBucket(rawQuality);
      if (!bucket) continue;

      const existing = videoByQuality.get(bucket);
      if (!existing || (existing.ext !== "MP4" && ext === "mp4")) {
        videoByQuality.set(bucket, {
          id: `vid-${bucket}`,
          label: bucket,
          quality: bucket,
          ext: ext.toUpperCase(),
          type: "video",
          url: String(media.url),
          size: media.formattedSize ? String(media.formattedSize) : undefined,
        });
      }
    }

    if (videoByQuality.size === 0) {
      for (const media of validMedias) {
        const ext = String(media.extension || media.ext || "mp4").toLowerCase();
        const rawQuality = String(media.quality || "HD");
        const isAudio =
          media.type === "audio" ||
          ext === "mp3" ||
          ext === "m4a" ||
          ext === "opus" ||
          rawQuality.toLowerCase().includes("audio");
        if (isAudio) continue;

        const key = rawQuality.toUpperCase();
        if (!videoByQuality.has(key) && videoByQuality.size < 3) {
          videoByQuality.set(key, {
            id: `vid-fallback-${key}`,
            label: rawQuality,
            quality: rawQuality,
            ext: ext.toUpperCase(),
            type: "video",
            url: String(media.url),
            size: media.formattedSize ? String(media.formattedSize) : undefined,
          });
        }
      }
    }

    const order = ["4K", "1440p", "1080p", "720p", "480p"];
    const sortedVideos = Array.from(videoByQuality.values()).sort((a, b) => {
      const aIndex = order.indexOf(a.quality);
      const bIndex = order.indexOf(b.quality);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

    let bestAudio: MediaFormat | null = null;
    for (const media of validMedias) {
      const rawQuality = String(media.quality || "");
      const ext = String(media.extension || media.ext || "mp3").toLowerCase();
      const isAudio =
        media.type === "audio" ||
        ext === "mp3" ||
        ext === "m4a" ||
        ext === "opus" ||
        rawQuality.toLowerCase().includes("audio");
      if (!isAudio) continue;

      if (
        !bestAudio ||
        (bestAudio.ext !== "MP3" && ext === "mp3") ||
        (bestAudio.ext === "OPUS" && ext === "m4a")
      ) {
        bestAudio = {
          id: "audio-best",
          label: "Audio",
          quality: "Audio",
          ext: ext.toUpperCase(),
          type: "audio",
          url: String(media.url),
          size: media.formattedSize ? String(media.formattedSize) : undefined,
        };
      }
    }

    const formats = bestAudio ? [...sortedVideos, bestAudio] : sortedVideos;

    return NextResponse.json({
      title: data.title || "Video Download",
      thumbnail: data.thumbnail || null,
      duration: data.duration ?? null,
      source: data.source || detectSource(url),
      formats,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
