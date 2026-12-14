import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const CHANNEL_ID = /^UC[\w-]{22}$/;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export type ChannelMeta = {
  id: string;
  title: string;
};

export type ShelfVideo = {
  videoId: string;
  title: string;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
  thumbnail: string;
};

function decodeXml(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractChannelId(source: string): string | null {
  const direct = source.match(/\/channel\/(UC[\w-]{22})/);
  if (direct) return direct[1];
  if (CHANNEL_ID.test(source.trim())) return source.trim();
  const browse = source.match(/"browseId":"(UC[\w-]{22})"/);
  if (browse) return browse[1];
  const external = source.match(/"externalId":"(UC[\w-]{22})"/);
  if (external) return external[1];
  return null;
}

function toPageUrl(input: string): string | null {
  const raw = input.trim();
  if (CHANNEL_ID.test(raw)) return null;
  if (raw.startsWith("@")) return `https://www.youtube.com/${raw}`;
  if (/^[\w.-]{2,40}$/.test(raw) && !raw.includes(".")) {
    return `https://www.youtube.com/@${raw}`;
  }
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    if (!url.hostname.endsWith("youtube.com") && url.hostname !== "youtu.be") {
      throw new Error("Use a YouTube channel link or @handle.");
    }
    return url.toString();
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Use a")) throw err;
    throw new Error("Could not read that channel link.");
  }
}

async function resolveChannelId(input: string): Promise<string> {
  const inline = extractChannelId(input);
  if (inline && (CHANNEL_ID.test(input.trim()) || input.includes("/channel/"))) return inline;

  const page = toPageUrl(input);
  if (!page) {
    if (inline) return inline;
    throw new Error("Could not read that channel.");
  }

  const res = await fetch(page, {
    headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error("YouTube did not return that channel page.");
  const html = await res.text();
  const id = extractChannelId(html) ?? extractChannelId(page);
  if (!id) throw new Error("No public channel was found for that link.");
  return id;
}

function parseFeed(xml: string, channelId: string): { title: string; videos: ShelfVideo[] } {
  const feedTitle = decodeXml(xml.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "Channel");
  const entries = xml.split("<entry>").slice(1);
  const videos: ShelfVideo[] = [];

  for (const entry of entries) {
    const videoId = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
    if (!videoId) continue;
    const title = decodeXml(entry.match(/<media:title>([\s\S]*?)<\/media:title>/)?.[1] ?? entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "Untitled");
    const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1] ?? "";
    const thumb =
      entry.match(/<media:thumbnail[^>]*url="([^"]+)"/)?.[1] ??
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    videos.push({
      videoId,
      title,
      publishedAt,
      channelId,
      channelTitle: feedTitle,
      thumbnail: thumb,
    });
  }

  return { title: feedTitle, videos };
}

async function loadFeed(channelId: string) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error("Could not load that channel's public video feed.");
  const xml = await res.text();
  return parseFeed(xml, channelId);
}

export const addChannel = createServerFn({ method: "POST" })
  .validator(z.object({ input: z.string().trim().min(2).max(400) }))
  .handler(async ({ data }): Promise<ChannelMeta & { videos: ShelfVideo[] }> => {
    const id = await resolveChannelId(data.input);
    const feed = await loadFeed(id);
    return { id, title: feed.title, videos: feed.videos };
  });

export const refreshChannels = createServerFn({ method: "POST" })
  .validator(
    z.object({
      ids: z.array(z.string().regex(CHANNEL_ID)).max(20),
    }),
  )
  .handler(async ({ data }): Promise<{ videos: ShelfVideo[]; failed: string[] }> => {
    const settled = await Promise.allSettled(data.ids.map((id) => loadFeed(id)));
    const videos: ShelfVideo[] = [];
    const failed: string[] = [];
    settled.forEach((result, index) => {
      if (result.status === "fulfilled") videos.push(...result.value.videos);
      else failed.push(data.ids[index]!);
    });
    videos.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
    return { videos: videos.slice(0, 48), failed };
  });
