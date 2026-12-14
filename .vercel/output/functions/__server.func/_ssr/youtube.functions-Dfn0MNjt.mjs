import { a as string, i as object, t as array } from "../_libs/zod.mjs";
import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/youtube.functions-Dfn0MNjt.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var CHANNEL_ID = /^UC[\w-]{22}$/;
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
function decodeXml(text) {
	return text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&/g, "&").replace(/</g, "<").replace(/>/g, ">").replace(/"/g, "\"").replace(/&#39;/g, "'").trim();
}
function extractChannelId(source) {
	const direct = source.match(/\/channel\/(UC[\w-]{22})/);
	if (direct) return direct[1];
	if (CHANNEL_ID.test(source.trim())) return source.trim();
	const browse = source.match(/"browseId":"(UC[\w-]{22})"/);
	if (browse) return browse[1];
	const external = source.match(/"externalId":"(UC[\w-]{22})"/);
	if (external) return external[1];
	return null;
}
function toPageUrl(input) {
	const raw = input.trim();
	if (CHANNEL_ID.test(raw)) return null;
	if (raw.startsWith("@")) return `https://www.youtube.com/${raw}`;
	if (/^[\w.-]{2,40}$/.test(raw) && !raw.includes(".")) return `https://www.youtube.com/@${raw}`;
	try {
		const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
		if (!url.hostname.endsWith("youtube.com") && url.hostname !== "youtu.be") throw new Error("Use a YouTube channel link or @handle.");
		return url.toString();
	} catch (err) {
		if (err instanceof Error && err.message.startsWith("Use a")) throw err;
		throw new Error("Could not read that channel link.");
	}
}
async function resolveChannelId(input) {
	const inline = extractChannelId(input);
	if (inline && (CHANNEL_ID.test(input.trim()) || input.includes("/channel/"))) return inline;
	const page = toPageUrl(input);
	if (!page) {
		if (inline) return inline;
		throw new Error("Could not read that channel.");
	}
	const res = await fetch(page, {
		headers: {
			"User-Agent": UA,
			"Accept-Language": "en-US,en;q=0.9"
		},
		redirect: "follow"
	});
	if (!res.ok) throw new Error("YouTube did not return that channel page.");
	const id = extractChannelId(await res.text()) ?? extractChannelId(page);
	if (!id) throw new Error("No public channel was found for that link.");
	return id;
}
function parseFeed(xml, channelId) {
	const feedTitle = decodeXml(xml.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "Channel");
	const entries = xml.split("<entry>").slice(1);
	const videos = [];
	for (const entry of entries) {
		const videoId = entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
		if (!videoId) continue;
		const title = decodeXml(entry.match(/<media:title>([\s\S]*?)<\/media:title>/)?.[1] ?? entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "Untitled");
		const publishedAt = entry.match(/<published>([^<]+)<\/published>/)?.[1] ?? "";
		const thumb = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/)?.[1] ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
		videos.push({
			videoId,
			title,
			publishedAt,
			channelId,
			channelTitle: feedTitle,
			thumbnail: thumb
		});
	}
	return {
		title: feedTitle,
		videos
	};
}
async function loadFeed(channelId) {
	const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
	const res = await fetch(url, { headers: { "User-Agent": UA } });
	if (!res.ok) throw new Error("Could not load that channel's public video feed.");
	return parseFeed(await res.text(), channelId);
}
var addChannel_createServerFn_handler = createServerRpc({
	id: "d8c319e722f8edc74517f202168faf35f9fc2f58948c7244af80e4c413335184",
	name: "addChannel",
	filename: "src/lib/youtube.functions.ts"
}, (opts) => addChannel.__executeServer(opts));
var addChannel = createServerFn({ method: "POST" }).validator(object({ input: string().trim().min(2).max(400) })).handler(addChannel_createServerFn_handler, async ({ data }) => {
	const id = await resolveChannelId(data.input);
	const feed = await loadFeed(id);
	return {
		id,
		title: feed.title,
		videos: feed.videos
	};
});
var refreshChannels_createServerFn_handler = createServerRpc({
	id: "62cdc63cbf0dee6fcbb851a1bb5c81f785becee8b3617cebf4eceb493c8c2874",
	name: "refreshChannels",
	filename: "src/lib/youtube.functions.ts"
}, (opts) => refreshChannels.__executeServer(opts));
var refreshChannels = createServerFn({ method: "POST" }).validator(object({ ids: array(string().regex(CHANNEL_ID)).max(20) })).handler(refreshChannels_createServerFn_handler, async ({ data }) => {
	const settled = await Promise.allSettled(data.ids.map((id) => loadFeed(id)));
	const videos = [];
	const failed = [];
	settled.forEach((result, index) => {
		if (result.status === "fulfilled") videos.push(...result.value.videos);
		else failed.push(data.ids[index]);
	});
	videos.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
	return {
		videos: videos.slice(0, 48),
		failed
	};
});
//#endregion
export { addChannel_createServerFn_handler, refreshChannels_createServerFn_handler };
