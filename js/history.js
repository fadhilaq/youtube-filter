// Pure functions for the viewing history: one entry per video per day.

export const KEEP_DAYS = 30;

// The local calendar day, as YYYY-MM-DD.
export function dayOf(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysAgo(now, days) {
  return dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
}

// Drops entries older than KEEP_DAYS, counting today.
export function prune(entries, now) {
  const oldest = daysAgo(now, KEEP_DAYS - 1);
  return entries.filter((e) => e.day >= oldest);
}

// Adds watched seconds and moves the video to the front.
export function addWatch(entries, video, seconds, now) {
  const day = dayOf(now);
  const same = (e) => e.day === day && e.id === video.id;
  const before = entries.find(same)?.seconds ?? 0;
  const { id, title, channelTitle, thumb } = video;
  return prune([
    { day, id, title, channelTitle, thumb, seconds: before + seconds, last: now.getTime() },
    ...entries.filter((e) => !same(e)),
  ], now);
}

export function groupByDay(entries) {
  const days = new Map();
  for (const e of [...entries].sort((a, b) => b.last - a.last)) {
    if (!days.has(e.day)) days.set(e.day, { day: e.day, seconds: 0, entries: [] });
    const group = days.get(e.day);
    group.seconds += e.seconds;
    group.entries.push(e);
  }
  return [...days.values()];
}

// Total seconds over the last `days` calendar days, including today.
export function totalSince(entries, days, now) {
  const oldest = daysAgo(now, days - 1);
  return entries.reduce((sum, e) => (e.day >= oldest ? sum + e.seconds : sum), 0);
}

export function formatWatchTime(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return seconds > 0 ? 'under 1 min' : '0 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
}
