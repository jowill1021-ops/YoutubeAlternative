# YouTube Curated Feed

A simple, self-contained web application that lets you add specific YouTube channels and view a chronological feed of their latest videos. Only the channels you choose appear—no YouTube recommendation algorithm.

## Features

- Add channels by URL, `@handle`, or channel ID
- Stores your channel list and API key in the browser (localStorage)
- Fetches recent uploads via the official YouTube Data API v3
- Clean card-based feed sorted by publish date (newest first)
- Videos play via embedded YouTube player (iframe) directly in the feed
- Title links still open the video on YouTube if preferred
- Works offline for the UI; requires network only for API calls

## Requirements

1. A free **YouTube Data API v3** key from Google Cloud Console.
2. A modern browser.

## How to get a YouTube API key

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (or select an existing one).
3. Enable the **YouTube Data API v3**.
4. Go to **Credentials** → **Create credentials** → **API key**.
5. (Recommended) Restrict the key to the YouTube Data API v3 and to your domain or `localhost` if desired.
6. Copy the key and paste it into the app.

Free quota is sufficient for personal use with a modest number of channels.

## Running the project

### Option A – Open directly (simplest)

Because the app uses only static files and the browser’s `fetch`, you can open `index.html` directly in a browser in many environments.  
However, some browsers block local `fetch` to external APIs when the page is served from `file://`.  

### Option B – Local static server (recommended)

From the project folder:

```bash
# Python 3
python -m http.server 8080

# or Node (if you have it)
npx serve .
```

Then open http://localhost:8080 in your browser.

### Option C – Deploy

Upload the three files (`index.html`, `styles.css`, `app.js`) to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.).

## Usage

1. Paste your YouTube API key into the field (it is saved locally).
2. Paste a channel URL, `@handle`, or channel ID and click **Add Channel**.
3. Click **Refresh Feed** (or it loads automatically after adding a channel).
4. Click any video card to open it on YouTube.

## Limitations & Notes

- Only public videos are returned.
- The free API quota is limited; the app requests a small number of recent videos per channel to stay conservative.
- The API key is stored in localStorage (visible to anyone with access to the browser). Do not use a high-privilege key.
- This is a personal tool prototype. For multi-user production use you would move the API key to a backend and add authentication.

## Project structure

```
youtube-feed/
├── index.html      # Main page
├── styles.css      # Dark theme styling
├── app.js          # All application logic
└── README.md       # This file
```

## Next possible improvements

- Persist more metadata / offline caching of results
- Add Substack RSS support (as discussed previously)
- Package as a Progressive Web App or Flutter/React Native Android app
- Simple backend to hide the API key and support multiple users
- Click-to-expand player (load iframe only on demand) for better performance with many videos

---

Created as a working prototype for a curated YouTube feed.
