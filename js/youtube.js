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

// Looks up a parsed source and returns the entry stored in the allowlist.
export async function resolveSource(key, source) {
  if (source.type === 'playlist') {
    const { items = [] } = await call(key, 'playlists', { part: 'snippet', id: source.value });
    if (!items.length) throw new ApiError('No public playlist found at that address.', 'notFound');
    return { id: source.value, type: 'playlist', title: items[0].snippet.title, playlistId: source.value };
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
    batches.map((b) => call(key, 'videos', { part: 'snippet,contentDetails,status', id: b.join(',') })),
  );
  return pages.flatMap((p) => p.items ?? []).map((v) => ({
    id: v.id,
    title: v.snippet.title,
    channelId: v.snippet.channelId,
    channelTitle: v.snippet.channelTitle,
    published: v.snippet.publishedAt,
    thumb: (v.snippet.thumbnails?.medium ?? v.snippet.thumbnails?.default)?.url ?? '',
    seconds: parseDuration(v.contentDetails.duration),
    live: v.snippet.liveBroadcastContent,
    embeddable: v.status.embeddable,
  }));
}
