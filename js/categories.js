// Categories group loaded videos by keyword. The name always counts as one.

export const DEFAULT_CATEGORIES = ['Minecraft', 'LEGO', 'Doraemon', 'BabyBus']
  .map((name) => ({ name, keywords: [] }));

export function parseKeywords(text) {
  return [...new Set(text.split(',').map((k) => k.trim()).filter(Boolean))];
}

// Ignores spaces and punctuation inside a keyword, so "babybus" finds
// "Baby Bus" and "Baby-Bus", but "lego" does not find "allegory".
function pattern(keyword) {
  const chars = keyword.normalize('NFKC').match(/[\p{L}\p{M}\p{N}]/gu);
  return chars && new RegExp(`(?<![a-z0-9])${chars.join('[^\\p{L}\\p{M}\\p{N}]*')}`, 'iu');
}

// Returns a test for videos. Titles, channel names and playlist names count.
export function categoryMatcher(category, sources) {
  const patterns = [category.name, ...category.keywords].map(pattern).filter(Boolean);
  const hit = (text) => patterns.some((p) => p.test(text.normalize('NFKC')));
  const sourceIds = new Set(sources.filter((s) => hit(s.title)).map((s) => s.id));
  return (v) => hit(v.title) || hit(v.channelTitle) || v.sources.some((id) => sourceIds.has(id));
}

export const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
