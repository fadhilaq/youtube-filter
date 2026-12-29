// Packs the settings into text for a setup link, and safely unpacks them.
// The link carries them after the "#", which browsers never send to a server.

const isText = (v) => typeof v === 'string' && v.length > 0;

export function packSettings({ apiKey, sources, categories, hideShorts, hideLive, pin }) {
  // Channel pictures are left out to keep the link short; the app looks them up.
  const list = sources.map(({ id, type, title, playlistId }) => ({ id, type, title, playlistId }));
  const data = { apiKey, sources: list, categories, hideShorts, hideLive, pin: pin && { salt: pin.salt, hash: pin.hash } };
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Returns the settings, or null if the text is damaged or incomplete.
export function unpackSettings(text) {
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!isText(data.apiKey) || !Array.isArray(data.sources)) return null;
    const sources = data.sources.map(({ id, type, title, playlistId }) => ({ id, type, title, playlistId }));
    if (!sources.every((s) => Object.values(s).every(isText))) return null;
    const pin = data.pin && isText(data.pin.salt) && isText(data.pin.hash)
      ? { salt: data.pin.salt, hash: data.pin.hash, fails: 0, lockedUntil: 0 } : null;
    // Links made before categories existed keep the device's own.
    const categories = Array.isArray(data.categories)
      ? data.categories.filter((c) => isText(c?.name))
        .map((c) => ({ name: c.name, keywords: Array.isArray(c.keywords) ? c.keywords.filter(isText) : [] }))
      : null;
    return {
      apiKey: data.apiKey, sources, pin, ...(categories && { categories }),
      hideShorts: data.hideShorts !== false, hideLive: data.hideLive === true,
    };
  } catch {
    return null;
  }
}
