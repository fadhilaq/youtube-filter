// Pure functions: no DOM, no network.

// Shorts can be up to three minutes long, and the YouTube API does not say
// which videos are Shorts, so length is the only documented signal.
export const SHORT_MAX_SECONDS = 180;

export function parseDuration(iso) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso ?? '');
  if (!m) return 0;
  const [d, h, min, s] = m.slice(1).map((n) => Number(n ?? 0));
  return d * 86400 + h * 3600 + min * 60 + s;
}

export function formatDuration(total) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const CHANNEL_ID = /^UC[\w-]{22}$/;
const PLAYLIST_ID = /^(PL|UU|OL|FL)[\w-]{10,}$/;

// Turns what a person pastes into something the API can look up, or null.
export function parseSource(input) {
  const text = input.trim();
  if (CHANNEL_ID.test(text)) return { type: 'channel', by: 'id', value: text };
  if (PLAYLIST_ID.test(text)) return { type: 'playlist', value: text };
  if (/^@[^\s/?#]+$/.test(text)) return { type: 'channel', by: 'forHandle', value: text };

  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!/^((www|m)\.)?(youtube\.com|youtu\.be)$/i.test(url.hostname)) return null;

  const list = url.searchParams.get('list');
  if (list && PLAYLIST_ID.test(list)) return { type: 'playlist', value: list };

  let parts;
  try {
    parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  if (parts[0]?.length > 1 && parts[0].startsWith('@')) {
    return { type: 'channel', by: 'forHandle', value: parts[0] };
  }
  if (parts[0] === 'channel' && CHANNEL_ID.test(parts[1] ?? '')) {
    return { type: 'channel', by: 'id', value: parts[1] };
  }
  if (parts[0] === 'user' && parts[1]) {
    return { type: 'channel', by: 'forUsername', value: parts[1] };
  }
  return null;
}

// Gives every video without one a random place after those already placed, so
// loading more videos does not move the ones on screen.
export function extendOrder(order, ids, random = Math.random) {
  const base = order.size;
  for (const id of ids) if (!order.has(id)) order.set(id, base + random());
}

// `order` maps video ids to their shuffled place; see extendOrder.
export function selectVideos(videos, { hideShorts, hideLive, sourceId = '', query = '', sort = 'date', order }) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return videos
    .filter((v) => {
      if (v.live === 'upcoming' || !v.embeddable) return false;
      if (hideLive && v.live === 'live') return false;
      // A running live stream has no duration yet; it is not a Short.
      if (hideShorts && v.live !== 'live' && v.seconds <= SHORT_MAX_SECONDS) return false;
      if (sourceId && !v.sources.includes(sourceId)) return false;
      const text = `${v.title} ${v.channelTitle}`.toLowerCase();
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => {
      if (sort === 'views' && a.views !== b.views) return b.views - a.views;
      if (sort === 'shuffle' && order) return order.get(a.id) - order.get(b.id);
      return b.published.localeCompare(a.published);
    });
}

// A random few of the videos the filters allow, leaving out the current one.
export function pickSuggestions(videos, options, currentId, count = 4, random = Math.random) {
  const pool = selectVideos(videos, options).filter((v) => v.id !== currentId);
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
