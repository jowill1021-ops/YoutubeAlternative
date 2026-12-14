import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Play, RefreshCw, Trash2, Tv } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addChannel, refreshChannels, type ChannelMeta, type ShelfVideo } from "@/lib/youtube.functions";

export const Route = createFileRoute("/")({ component: Home });

const STORAGE_KEY = "channel-shelf-v1";

const SAMPLES: ChannelMeta[] = [
  { id: "UCHnyfMqiRRG1u-2MsSQLbXA", title: "Veritasium" },
  { id: "UCYO_jab_esuFRV4b17AJtAw", title: "3Blue1Brown" },
  { id: "UCsXVk37bltHxD1rDPwtNM8Q", title: "Kurzgesagt" },
];

function loadSaved(): ChannelMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as ChannelMeta[]) : [];
    return Array.isArray(parsed) ? parsed.filter((c) => typeof c?.id === "string") : [];
  } catch {
    return [];
  }
}

function formatWhen(iso: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function Home() {
  const add = useServerFn(addChannel);
  const refresh = useServerFn(refreshChannels);
  const [channels, setChannels] = useState<ChannelMeta[]>([]);
  const [videos, setVideos] = useState<ShelfVideo[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<"idle" | "add" | "load">("idle");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadSaved();
    setChannels(saved);
    setReady(true);
    if (saved.length) void pull(saved.map((c) => c.id));
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(channels));
  }, [channels, ready]);

  async function pull(ids: string[]) {
    if (!ids.length) {
      setVideos([]);
      return;
    }
    setBusy("load");
    setError("");
    try {
      const result = await refresh({ data: { ids } });
      setVideos(result.videos);
      setNotice(
        result.failed.length
          ? `Updated. ${result.failed.length} channel feed could not be loaded.`
          : `Showing ${result.videos.length} recent videos.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not refresh the shelf.");
    } finally {
      setBusy("idle");
    }
  }

  async function onAdd(raw: string) {
    const value = raw.trim();
    if (!value) return;
    setBusy("add");
    setError("");
    try {
      const result = await add({ data: { input: value } });
      setChannels((current) => {
        if (current.some((c) => c.id === result.id)) return current;
        return [...current, { id: result.id, title: result.title }];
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

  function remove(id: string) {
    setChannels((current) => current.filter((c) => c.id !== id));
    setVideos((current) => current.filter((v) => v.channelId !== id));
    if (playing) setPlaying(null);
  }

  const groupedCount = useMemo(() => channels.length, [channels]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-col gap-3 sm:mb-10">
        <div className="flex items-center gap-2 text-primary">
          <Tv className="size-5" aria-hidden />
          <p className="text-sm font-medium tracking-wide uppercase">Channel Shelf</p>
        </div>
        <h1 className="font-display text-4xl leading-tight text-fg sm:text-5xl">Only the channels you pick.</h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted">
          Paste a YouTube channel link or @handle. New uploads from those channels show up here, in order, with no
          recommendations mixed in.
        </p>
      </header>

      <section className="rounded-card border border-border bg-surface p-4 sm:p-5">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void onAdd(input);
          }}
        >
          <label className="sr-only" htmlFor="channel">
            Channel link or handle
          </label>
          <input
            id="channel"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="@veritasium or a channel URL"
            className="min-h-11 flex-1 rounded-lg border border-border bg-surface-2 px-3 text-fg outline-none placeholder:text-muted focus:border-primary"
          />
          <button
            type="submit"
            disabled={busy !== "idle"}
            className="min-h-11 rounded-lg bg-primary px-4 font-medium text-primary-ink disabled:opacity-60"
          >
            {busy === "add" ? "Adding…" : "Add channel"}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={busy !== "idle" || channels.some((c) => c.id === sample.id)}
              onClick={() => void onAdd(sample.id)}
              className="min-h-11 rounded-full border border-border bg-surface-2 px-3 text-sm text-fg disabled:opacity-40"
            >
              Add {sample.title}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-primary">{error}</p> : null}
        {!error && notice ? <p className="mt-3 text-sm text-muted">{notice}</p> : null}
      </section>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-fg">Your channels</h2>
          <button
            type="button"
            onClick={() => void pull(channels.map((c) => c.id))}
            disabled={!channels.length || busy !== "idle"}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-fg disabled:opacity-40"
          >
            <RefreshCw className="size-4" aria-hidden />
            Refresh
          </button>
        </div>
        {groupedCount === 0 ? (
          <p className="rounded-card border border-dashed border-border px-4 py-6 text-muted">
            Nothing saved yet. Add a channel above, or use one of the samples.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {channels.map((channel) => (
              <li
                key={channel.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{channel.title}</p>
                  <p className="truncate text-sm text-muted">{channel.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(channel.id)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
                  aria-label={`Remove ${channel.title}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-4 font-display text-2xl text-fg">Latest videos</h2>
        {busy === "load" && videos.length === 0 ? (
          <p className="text-muted">Loading videos…</p>
        ) : videos.length === 0 ? (
          <p className="text-muted">Videos from your channels will appear here.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {videos.map((video) => {
              const active = playing === video.videoId;
              return (
                <article key={video.videoId} className="overflow-hidden rounded-card border border-border bg-surface">
                  <div className="relative aspect-video bg-bg">
                    {active ? (
                      <iframe
                        className="absolute inset-0 h-full w-full"
                        src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <button
                        type="button"
                        className="absolute inset-0 h-full w-full"
                        onClick={() => setPlaying(video.videoId)}
                        aria-label={`Play ${video.title}`}
                      >
                        <img src={video.thumbnail} alt="" className="h-full w-full object-cover" />
                        <span className="absolute inset-0 flex items-center justify-center bg-bg/25">
                          <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-ink">
                            <Play className="ml-0.5 size-5 fill-current" />
                          </span>
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-medium leading-snug">{video.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {video.channelTitle}
                      {video.publishedAt ? ` · ${formatWhen(video.publishedAt)}` : ""}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
