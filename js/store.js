import { DEFAULT_CATEGORIES } from './categories.js';

// The app's original name. Changing it would lose everyone's saved settings.
export const KEY = 'youtube-filter';
const DEFAULTS = {
  apiKey: '', sources: [], categories: DEFAULT_CATEGORIES, sort: 'date',
  hideShorts: true, hideLive: false, pin: null,
};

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

const HISTORY_KEY = 'youtube-filter-history';

export function loadHistory() {
  try {
    const entries = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // Storage is full: playing the video matters more than recording it.
  }
}
