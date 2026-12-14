/**
 * YouTube Curated Feed
 * Stores channels and API key in localStorage.
 * Fetches recent uploads via the official YouTube Data API v3.
 */

const STORAGE_KEYS = {
  channels: "yt_curated_channels",
  apiKey: "yt_curated_api_key",
};

const MAX_VIDEOS_PER_CHANNEL = 8;
const MAX_TOTAL_VIDEOS = 40;

// ---------- DOM elements ----------
const channelInput = document.getElementById("channel-input");
const addChannelForm = document.getElementById("add-channel-form");
const channelListEl = document.getElementById("channel-list");
const sourceStatus = document.getElementById("source-status");
const apiKeyInput = document.getElementById("api-key-input");
const refreshBtn = document.getElementById("refresh-btn");
const feedStatus = document.getElementById("feed-status");
const videoFeed = document.getElementById("video-feed");

// ---------- State ----------
let channels = loadChannels();
let apiKey = loadApiKey();

// ---------- Initialization ----------
apiKeyInput.value = apiKey || "";
renderChannelList();
if (channels.length > 0 && apiKey) {
  loadFeed();
} else {
  showEmptyFeed();
}

// ---------- Event listeners ----------
addChannelForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const raw = channelInput.value.trim();
  if (!raw) return;

  if (!apiKey) {
    setStatus(sourceStatus, "Please enter a YouTube Data API key first.", "error");
    return;
  }

  setStatus(sourceStatus, "Resolving channel…");
  try {
    const channel = await resolveChannel(raw, apiKey);
    if (channels.some((c) => c.id === channel.id)) {
      setStatus(sourceStatus, "That channel is already added.", "error");
      return;
    }
    channels.push(channel);
    saveChannels();
    renderChannelList();
    channelInput.value = "";
    setStatus(sourceStatus, `Added “${channel.title}”.`, "success");
    loadFeed();
  } catch (err) {
    console.error(err);
    setStatus(sourceStatus, err.message || "Could not resolve channel.", "error");
  }
});

apiKeyInput.addEventListener("change", () => {
  apiKey = apiKeyInput.value.trim();
  saveApiKey(apiKey);
  if (apiKey && channels.length > 0) {
    loadFeed();
  }
});

refreshBtn.addEventListener("click", () => {
  if (!apiKey) {
    setStatus(feedStatus, "Enter a YouTube API key first.", "error");
    return;
  }
  if (channels.length === 0) {
    setStatus(feedStatus, "Add at least one channel.", "error");
    return;
  }
  loadFeed();
});

// ---------- Persistence ----------
function loadChannels() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.channels);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveChannels() {
  localStorage.setItem(STORAGE_KEYS.channels, JSON.stringify(channels));
}

function loadApiKey() {
  return localStorage.getItem(STORAGE_KEYS.apiKey) || "";
}

function saveApiKey(key) {
  if (key) {
    localStorage.setItem(STORAGE_KEYS.apiKey, key);
  } else {
    localStorage.removeItem(STORAGE_KEYS.apiKey);
  }
}

// ---------- Rendering ----------
function renderChannelList() {
  channelListEl.innerHTML = "";
  if (channels.length === 0) {
    channelListEl.innerHTML = `<li class="empty-state" style="padding:1rem 0">No channels added yet.</li>`;
    return;
  }

  channels.forEach((ch) => {
    const li = document.createElement("li");
    li.className = "channel-item";
    li.innerHTML = `
      <div class="info">
        <span class="title">${escapeHtml(ch.title)}</span>
        <span class="id">${escapeHtml(ch.id)}</span>
      </div>
      <button class="remove-btn" data-id="${ch.id}">Remove</button>
    `;
    li.querySelector(".remove-btn").addEventListener("click", () => {
      channels = channels.filter((c) => c.id !== ch.id);
      saveChannels();
      renderChannelList();
      loadFeed();
    });
    channelListEl.appendChild(li);
  });
}

function showEmptyFeed() {
  videoFeed.innerHTML = `
    <div class="empty-state">
      <p>Add one or more YouTube channels and provide an API key to see videos here.</p>
    </div>
  `;
  feedStatus.textContent = "";
}

function renderVideos(videos) {
  videoFeed.innerHTML = "";
  if (!videos || videos.length === 0) {
    videoFeed.innerHTML = `<div class="empty-state"><p>No videos found for the selected channels.</p></div>`;
    return;
  }

  videos.forEach((v) => {
    const card = document.createElement("article");
    card.className = "video-card";
    const watchUrl = `https://www.youtube.com/watch?v=${v.videoId}`;
    const embedUrl = `https://www.youtube.com/embed/${v.videoId}?rel=0&modestbranding=1`;

    card.innerHTML = `
      <div class="player-wrap">
        <iframe
          src="${embedUrl}"
          title="${escapeHtml(v.title)}"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
          loading="lazy"
        ></iframe>
      </div>
      <div class="body">
        <h3 class="title">
          <a href="${watchUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.title)}</a>
        </h3>
        <div class="meta">
          <span>${escapeHtml(v.channelTitle)}</span>
          <span>${formatDate(v.publishedAt)}</span>
        </div>
      </div>
    `;
    videoFeed.appendChild(card);
  });
}

// ---------- YouTube API helpers ----------
async function resolveChannel(input, key) {
  // Accept: full URL, @handle, channel ID (UC...), or custom URL
  let channelId = null;
  let handle = null;

  // Channel ID
  if (/^UC[\w-]{22}$/.test(input)) {
    channelId = input;
  }
  // Handle
  else if (input.startsWith("@")) {
    handle = input.slice(1);
  }
  // URL patterns
  else {
    try {
      const url = new URL(input.startsWith("http") ? input : `https://${input}`);
      const path = url.pathname;

      // /channel/UCxxxx
      const channelMatch = path.match(/\/channel\/(UC[\w-]{22})/);
      if (channelMatch) channelId = channelMatch[1];

      // /@handle
      const handleMatch = path.match(/\/@([\w.-]+)/);
      if (handleMatch) handle = handleMatch[1];

      // /c/ or /user/ (older)
      const userMatch = path.match(/\/(c|user)\/([\w.-]+)/);
      if (userMatch && !channelId && !handle) {
        // Fall back to search by username (less reliable)
        handle = userMatch[2];
      }
    } catch {
      // treat as possible handle or ID
      if (input.startsWith("UC")) channelId = input;
      else handle = input.replace(/^@/, "");
    }
  }

  if (channelId) {
    const data = await ytFetch("channels", {
      part: "snippet,contentDetails",
      id: channelId,
      key,
    });
    if (!data.items || data.items.length === 0) {
      throw new Error("Channel not found for that ID.");
    }
    return normalizeChannel(data.items[0]);
  }

  if (handle) {
    // Prefer forHandle (modern)
    let data = await ytFetch("channels", {
      part: "snippet,contentDetails",
      forHandle: handle,
      key,
    });

    if (!data.items || data.items.length === 0) {
      // Fallback to forUsername (legacy)
      data = await ytFetch("channels", {
        part: "snippet,contentDetails",
        forUsername: handle,
        key,
      });
    }

    if (!data.items || data.items.length === 0) {
      throw new Error(`Could not find a channel for “${handle}”.`);
    }
    return normalizeChannel(data.items[0]);
  }

  throw new Error("Could not parse channel URL, handle, or ID.");
}

function normalizeChannel(item) {
  return {
    id: item.id,
    title: item.snippet.title,
    thumbnail: item.snippet.thumbnails?.default?.url || "",
    uploadsPlaylistId: item.contentDetails?.relatedPlaylists?.uploads || null,
  };
}

async function fetchChannelVideos(channel, key) {
  if (!channel.uploadsPlaylistId) {
    // Resolve uploads playlist if missing
    const data = await ytFetch("channels", {
      part: "contentDetails",
      id: channel.id,
      key,
    });
    channel.uploadsPlaylistId =
      data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!channel.uploadsPlaylistId) {
      throw new Error(`No uploads playlist for ${channel.title}`);
    }
  }

  const data = await ytFetch("playlistItems", {
    part: "snippet,contentDetails",
    playlistId: channel.uploadsPlaylistId,
    maxResults: MAX_VIDEOS_PER_CHANNEL,
    key,
  });

  if (!data.items) return [];

  return data.items
    .filter((item) => item.snippet?.resourceId?.videoId)
    .map((item) => ({
      videoId: item.snippet.resourceId.videoId,
      title: item.snippet.title,
      publishedAt: item.snippet.publishedAt || item.contentDetails?.videoPublishedAt,
      channelTitle: channel.title,
      channelId: channel.id,
      thumbnail:
        item.snippet.thumbnails?.medium?.url ||
        item.snippet.thumbnails?.high?.url ||
        item.snippet.thumbnails?.default?.url ||
        "",
    }));
}

async function loadFeed() {
  if (!apiKey) {
    setStatus(feedStatus, "API key required.", "error");
    return;
  }
  if (channels.length === 0) {
    showEmptyFeed();
    return;
  }

  refreshBtn.disabled = true;
  setStatus(feedStatus, "Loading videos…");

  try {
    const results = await Promise.allSettled(
      channels.map((ch) => fetchChannelVideos(ch, apiKey))
    );

    let allVideos = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") {
        allVideos = allVideos.concat(r.value);
      } else {
        console.warn(`Failed for ${channels[i].title}:`, r.reason);
      }
    });

    // Sort newest first
    allVideos.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    allVideos = allVideos.slice(0, MAX_TOTAL_VIDEOS);

    renderVideos(allVideos);
    setStatus(
      feedStatus,
      `Showing ${allVideos.length} recent videos from ${channels.length} channel${channels.length === 1 ? "" : "s"}.`,
      "success"
    );
  } catch (err) {
    console.error(err);
    setStatus(feedStatus, err.message || "Failed to load feed.", "error");
  } finally {
    refreshBtn.disabled = false;
  }
}

async function ytFetch(endpoint, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  });

  const res = await fetch(url.toString());
  const data = await res.json();

  if (!res.ok) {
    const msg =
      data?.error?.message ||
      data?.error?.errors?.[0]?.message ||
      `YouTube API error (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

// ---------- Utilities ----------
function setStatus(el, text, type = "") {
  el.textContent = text;
  el.className = "status" + (type ? ` ${type}` : "");
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}
