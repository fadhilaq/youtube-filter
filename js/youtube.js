import { parseDuration } from './filters.js';

const BASE = 'https://www.googleapis.com/youtube/v3/';

export class ApiError extends Error {
  constructor(message, reason) {
    super(message);
    this.reason = reason;
  }
}

async function call(key, resource, params) {
  const query = new URLSearchParams({ ...params, key });
  let res;
  try {
    res = await fetch(`${BASE}${resource}?${query}`);
  } catch {
    throw new ApiError('Could not reach YouTube. Check your connection and try again.', 'network');
  }
  const body = await res.json().catch(() => ({}));
  if (res.ok) return body;

  const reason = body.error?.errors?.[0]?.reason ?? '';
  if (reason === 'quotaExceeded') {
    throw new ApiError("Today's YouTube API quota is used up. It resets at midnight Pacific time.", reason);
  }
  const detail = (body.error?.message ?? `HTTP ${res.status}`).replace(/<[^>]*>/g, '');
  throw new ApiError(`YouTube refused the request: ${detail}`, reason);
}

const thumbOf = (snippet) => (snippet.thumbnails?.medium ?? snippet.thumbnails?.default)?.url ?? '';

// Finds the pictures of stored sources. Returns a map from source id to URL.
export async function getSourceThumbs(key, sources) {
  const jobs = [];
  for (const [type, resource] of [['channel', 'channels'], ['playlist', 'playlists']]) {
    const ids = sources.filter((s) => s.type === type).map((s) => s.id);
    for (let i = 0; i < ids.length; i += 50) {
      jobs.push(call(key, resource, { part: 'snippet', id: ids.slice(i, i + 50).join(','), maxResults: 50 }));
    }
  }
  const pages = await Promise.all(jobs);
  return new Map(pages.flatMap((p) => p.items ?? []).map((i) => [i.id, thumbOf(i.snippet)]));
}

// Looks up a parsed source and returns the entry stored in the allowlist.
export async function resolveSource(key, source) {
  if (source.type === 'playlist') {
    const { items = [] } = await call(key, 'playlists', { part: 'snippet', id: source.value });
    if (!items.length) throw new ApiError('No public playlist found at that address.', 'notFound');
    return { id: source.value, type: 'playlist', title: items[0].snippet.title, playlistId: source.value, thumb: thumbOf(items[0].snippet) };
  }
  const { items = [] } = await call(key, 'channels', {
    part: 'snippet,contentDetails',
    [source.by]: source.value,
  });
  if (!items.length) throw new ApiError('No channel found with that name.', 'notFound');
  return {
    id: items[0].id,
    type: 'channel',
    title: items[0].snippet.title,
    playlistId: items[0].contentDetails.relatedPlaylists.uploads,
    thumb: thumbOf(items[0].snippet),
  };
}

// One page of a source's video ids. next is null when there are no more.
export async function listVideoIds(key, source, pageToken) {
  const params = { part: 'contentDetails', playlistId: source.playlistId, maxResults: 25 };
  if (pageToken) params.pageToken = pageToken;
  try {
    const body = await call(key, 'playlistItems', params);
    return {
      ids: (body.items ?? []).map((i) => i.contentDetails.videoId),
      next: body.nextPageToken ?? null,
    };
  } catch (err) {
    // A channel that has never uploaded has no uploads playlist.
    if (source.type === 'channel' && err.reason === 'playlistNotFound') return { ids: [], next: null };
    throw err;
  }
}

export async function getVideos(key, ids) {
  const batches = [];
  for (let i = 0; i < ids.length; i += 50) batches.push(ids.slice(i, i + 50));
  const pages = await Promise.all(
    batches.map((b) => call(key, 'videos', { part: 'snippet,contentDetails,status,statistics', id: b.join(',') })),
  );
  return pages.flatMap((p) => p.items ?? []).map((v) => ({
    id: v.id,
    title: v.snippet.title,
    channelId: v.snippet.channelId,
    channelTitle: v.snippet.channelTitle,
    published: v.snippet.publishedAt,
    thumb: thumbOf(v.snippet),
    views: Number(v.statistics?.viewCount ?? 0),
    seconds: parseDuration(v.contentDetails.duration),
    live: v.snippet.liveBroadcastContent,
    embeddable: v.status.embeddable,
  }));
}
