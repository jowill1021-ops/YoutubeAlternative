import { i as __toESM } from "../_runtime.mjs";
import { U as isRedirect, b as require_jsx_runtime, q as require_react, y as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as string, i as object, t as array } from "../_libs/zod.mjs";
import { a as Play, i as RefreshCw, r as Trash2, t as Tv } from "../_libs/lucide-react.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CJqy7wyw.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var CHANNEL_ID = /^UC[\w-]{22}$/;
var addChannel = createServerFn({ method: "POST" }).validator(object({ input: string().trim().min(2).max(400) })).handler(createSsrRpc("d8c319e722f8edc74517f202168faf35f9fc2f58948c7244af80e4c413335184"));
var refreshChannels = createServerFn({ method: "POST" }).validator(object({ ids: array(string().regex(CHANNEL_ID)).max(20) })).handler(createSsrRpc("62cdc63cbf0dee6fcbb851a1bb5c81f785becee8b3617cebf4eceb493c8c2874"));
var STORAGE_KEY = "channel-shelf-v1";
var SAMPLES = [
	{
		id: "UCHnyfMqiRRG1u-2MsSQLbXA",
		title: "Veritasium"
	},
	{
		id: "UCYO_jab_esuFRV4b17AJtAw",
		title: "3Blue1Brown"
	},
	{
		id: "UCsXVk37bltHxD1rDPwtNM8Q",
		title: "Kurzgesagt"
	}
];
function loadSaved() {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed.filter((c) => typeof c?.id === "string") : [];
	} catch {
		return [];
	}
}
function formatWhen(iso) {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return date.toLocaleDateString(void 0, {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function Home() {
	const add = useServerFn(addChannel);
	const refresh = useServerFn(refreshChannels);
	const [channels, setChannels] = (0, import_react.useState)([]);
	const [videos, setVideos] = (0, import_react.useState)([]);
	const [playing, setPlaying] = (0, import_react.useState)(null);
	const [input, setInput] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)("idle");
	const [notice, setNotice] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [ready, setReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const saved = loadSaved();
		setChannels(saved);
		setReady(true);
		if (saved.length) pull(saved.map((c) => c.id));
	}, []);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		localStorage.setItem(STORAGE_KEY, JSON.stringify(channels));
	}, [channels, ready]);
	async function pull(ids) {
		if (!ids.length) {
			setVideos([]);
			return;
		}
		setBusy("load");
		setError("");
		try {
			const result = await refresh({ data: { ids } });
			setVideos(result.videos);
			setNotice(result.failed.length ? `Updated. ${result.failed.length} channel feed could not be loaded.` : `Showing ${result.videos.length} recent videos.`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not refresh the shelf.");
		} finally {
			setBusy("idle");
		}
	}
	async function onAdd(raw) {
		const value = raw.trim();
		if (!value) return;
		setBusy("add");
		setError("");
		try {
			const result = await add({ data: { input: value } });
			setChannels((current) => {
				if (current.some((c) => c.id === result.id)) return current;
				return [...current, {
					id: result.id,
					title: result.title
				}];
			});
			setVideos((current) => {
				const rest = current.filter((v) => v.channelId !== result.id);
				return [...result.videos, ...rest].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
			});
			setInput("");
			setNotice(`Added ${result.title}.`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not add that channel.");
		} finally {
			setBusy("idle");
		}
	}
	function remove(id) {
		setChannels((current) => current.filter((c) => c.id !== id));
		setVideos((current) => current.filter((v) => v.channelId !== id));
		if (playing) setPlaying(null);
	}
	const groupedCount = (0, import_react.useMemo)(() => channels.length, [channels]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 sm:py-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mb-8 flex flex-col gap-3 sm:mb-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-primary",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tv, {
							className: "size-5",
							"aria-hidden": true
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium tracking-wide uppercase",
							children: "Channel Shelf"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-4xl leading-tight text-fg sm:text-5xl",
						children: "Only the channels you pick."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-2xl text-base leading-relaxed text-muted",
						children: "Paste a YouTube channel link or @handle. New uploads from those channels show up here, in order, with no recommendations mixed in."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-card border border-border bg-surface p-4 sm:p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "flex flex-col gap-3 sm:flex-row",
						onSubmit: (event) => {
							event.preventDefault();
							onAdd(input);
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "sr-only",
								htmlFor: "channel",
								children: "Channel link or handle"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "channel",
								value: input,
								onChange: (event) => setInput(event.target.value),
								placeholder: "@veritasium or a channel URL",
								className: "min-h-11 flex-1 rounded-lg border border-border bg-surface-2 px-3 text-fg outline-none placeholder:text-muted focus:border-primary"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: busy !== "idle",
								className: "min-h-11 rounded-lg bg-primary px-4 font-medium text-primary-ink disabled:opacity-60",
								children: busy === "add" ? "Adding…" : "Add channel"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 flex flex-wrap gap-2",
						children: SAMPLES.map((sample) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: busy !== "idle" || channels.some((c) => c.id === sample.id),
							onClick: () => void onAdd(sample.id),
							className: "min-h-11 rounded-full border border-border bg-surface-2 px-3 text-sm text-fg disabled:opacity-40",
							children: ["Add ", sample.title]
						}, sample.id))
					}),
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-primary",
						children: error
					}) : null,
					!error && notice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-muted",
						children: notice
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-3 flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl text-fg",
						children: "Your channels"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void pull(channels.map((c) => c.id)),
						disabled: !channels.length || busy !== "idle",
						className: "inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-fg disabled:opacity-40",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: "size-4",
							"aria-hidden": true
						}), "Refresh"]
					})]
				}), groupedCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-card border border-dashed border-border px-4 py-6 text-muted",
					children: "Nothing saved yet. Add a channel above, or use one of the samples."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "flex flex-col gap-2",
					children: channels.map((channel) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate font-medium",
								children: channel.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm text-muted",
								children: channel.id
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => remove(channel.id),
							className: "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg",
							"aria-label": `Remove ${channel.title}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
						})]
					}, channel.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-8",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-4 font-display text-2xl text-fg",
					children: "Latest videos"
				}), busy === "load" && videos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted",
					children: "Loading videos…"
				}) : videos.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted",
					children: "Videos from your channels will appear here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: videos.map((video) => {
						const active = playing === video.videoId;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "overflow-hidden rounded-card border border-border bg-surface",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative aspect-video bg-bg",
								children: active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
									className: "absolute inset-0 h-full w-full",
									src: `https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`,
									title: video.title,
									allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
									allowFullScreen: true
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									className: "absolute inset-0 h-full w-full",
									onClick: () => setPlaying(video.videoId),
									"aria-label": `Play ${video.title}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: video.thumbnail,
										alt: "",
										className: "h-full w-full object-cover"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute inset-0 flex items-center justify-center bg-bg/25",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "flex size-12 items-center justify-center rounded-full bg-primary text-primary-ink",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "ml-0.5 size-5 fill-current" })
										})
									})]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "line-clamp-2 font-medium leading-snug",
									children: video.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-sm text-muted",
									children: [video.channelTitle, video.publishedAt ? ` · ${formatWhen(video.publishedAt)}` : ""]
								})]
							})]
						}, video.videoId);
					})
				})]
			})
		]
	});
}
//#endregion
export { Home as component };
