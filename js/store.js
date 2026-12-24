// The app's original name. Changing it would lose everyone's saved settings.
export const KEY = 'youtube-filter';
const DEFAULTS = { apiKey: '', sources: [], hideShorts: true, hideLive: false, pin: null };

export function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function save(settings) {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
