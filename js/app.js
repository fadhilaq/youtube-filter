import { formatDuration, parseSource, pickSuggestions, selectVideos } from './filters.js';
import { getVideos, listVideoIds, resolveSource } from './youtube.js';
import { KEY, load, loadHistory, save, saveHistory } from './store.js';
import { KEEP_DAYS, addWatch, formatWatchTime, groupByDay, prune, totalSince } from './history.js';
import { guidePage } from './guide.js';
import { PIN_PATTERN, checkPin, createPin } from './pin.js';
import { packSettings, unpackSettings } from './transfer.js';
import { play } from './player.js';

const main = document.querySelector('main');
const settings = load();
const view = { sourceId: '', query: '' };
let feed = newFeed();
let stopPlayer = null;
let renderId = 0; // Lets slow requests notice that the page has moved on.

function newFeed() {
  return { videos: new Map(), next: new Map(), errors: [], pending: null, loaded: false };
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

function resetFeed() {
  feed = newFeed();
}

// Fetches the next page of every approved source that still has one.
function loadPage(target = feed) {
  target.pending ??= (async () => {
    target.errors = [];
    const sources = settings.sources.filter((s) => target.next.get(s.id) !== null);
    const found = new Map();
    await Promise.all(sources.map(async (source) => {
      try {
        const { ids, next } = await listVideoIds(settings.apiKey, source, target.next.get(source.id));
        target.next.set(source.id, next);
        for (const id of ids) found.set(id, [...(found.get(id) ?? []), source.id]);
      } catch (err) {
        target.errors.push(`${source.title}: ${err.message}`);
      }
    }));
    const fresh = [...found.keys()].filter((id) => !target.videos.has(id));
    try {
      for (const v of await getVideos(settings.apiKey, fresh)) {
        target.videos.set(v.id, { ...v, sources: [] });
      }
    } catch (err) {
      target.errors.push(err.message);
    }
    for (const [id, sourceIds] of found) {
      const v = target.videos.get(id);
      if (v) v.sources = [...new Set([...v.sources, ...sourceIds])];
    }
    target.loaded = true;
  })().finally(() => { target.pending = null; });
  return target.pending;
}

function hasMore() {
  return settings.sources.some((s) => feed.next.get(s.id) !== null);
}

function card(v) {
  const date = new Date(v.published).toLocaleDateString(undefined, { dateStyle: 'medium' });
  return el('li', {},
    el('a', { className: 'card', href: `#/watch/${v.id}` },
      el('span', { className: 'thumb' },
        el('img', { src: v.thumb, alt: '', loading: 'lazy' }),
        el('span', { className: 'length' }, v.live === 'live' ? 'Live' : formatDuration(v.seconds))),
      el('span', { className: 'title' }, v.title),
      el('span', { className: 'meta' }, `${v.channelTitle} · ${date}`)));
}

async function renderFeed(id) {
  if (!settings.apiKey || !settings.sources.length) {
    main.replaceChildren(el('section', { className: 'empty' },
      el('h1', {}, 'Nothing here until you star it'),
      el('p', {}, settings.apiKey
        ? 'Star the first channel or playlist you want to watch.'
        : 'Add a YouTube API key, then star the channels you want to watch.'),
      el('div', { className: 'choices' },
        el('a', { className: 'button', href: '#/settings' }, 'Open settings'),
        el('a', { className: 'button plain', href: '#/guide' }, 'How to set up'))));
    return;
  }

  if (!settings.sources.some((s) => s.id === view.sourceId)) view.sourceId = '';
  const status = el('p', { className: 'status', role: 'status' });
  const errors = el('div', { role: 'alert' });
  const grid = el('ul', { className: 'grid' });
  const more = el('button', { type: 'button', hidden: true }, 'Load older videos');

  const draw = () => {
    const shown = selectVideos([...feed.videos.values()], { ...settings, ...view });
    grid.replaceChildren(...shown.map(card));
    errors.replaceChildren(...feed.errors.map((e) => el('p', { className: 'error' }, e)));
    status.textContent = feed.pending ? 'Loading videos…'
      : shown.length || feed.errors.length ? ''
      : 'No loaded videos match your filters.';
    more.hidden = !feed.loaded || !hasMore();
    more.disabled = Boolean(feed.pending);
  };
  const fetchMore = async () => {
    const pending = loadPage();
    draw();
    await pending;
    if (id === renderId) draw();
  };
  more.onclick = fetchMore;

  main.replaceChildren(
    el('div', { className: 'toolbar' },
      el('input', {
        type: 'search', value: view.query, placeholder: 'Search loaded videos',
        'aria-label': 'Search loaded videos',
        oninput: (e) => { view.query = e.target.value; draw(); },
      }),
      el('select', {
        'aria-label': 'Show videos from',
        onchange: (e) => { view.sourceId = e.target.value; draw(); },
      },
      el('option', { value: '' }, 'All starred'),
      ...settings.sources.map((s) => el('option', { value: s.id, selected: s.id === view.sourceId }, s.title))),
      el('button', { type: 'button', onclick: () => { resetFeed(); fetchMore(); } }, 'Refresh')),
    errors, status, grid, more);

  if (feed.loaded) draw();
  else await fetchMore();
}

// Returns the video only if it comes from an approved channel or playlist.
async function findApproved(videoId) {
  if (!feed.loaded && settings.sources.length) await loadPage();
  if (feed.videos.has(videoId)) return feed.videos.get(videoId);
  const [video] = settings.apiKey ? await getVideos(settings.apiKey, [videoId]) : [];
  return settings.sources.some((s) => s.id === video?.channelId) ? video : null;
}

async function renderWatch(id, videoId) {
  main.replaceChildren(el('p', { className: 'status', role: 'status' }, 'Loading video…'));
  let video;
  let problem = 'This video is not from a channel or playlist you starred.';
  try {
    video = await findApproved(videoId);
  } catch (err) {
    problem = err.message;
  }
  if (id !== renderId) return;
  if (!video) {
    main.replaceChildren(el('section', { className: 'empty' },
      el('h1', {}, 'Video not available here'), el('p', {}, problem),
      el('a', { className: 'button', href: '#/' }, 'Back to videos')));
    return;
  }

  const box = el('div', { className: 'player' });
  const finish = (message) => box.replaceChildren(el('div', { className: 'finished' },
    el('p', {}, message),
    el('a', { className: 'button', href: '#/' }, 'Back to videos'),
    el('button', { type: 'button', onclick: start }, 'Play again')));
  function start() {
    box.replaceChildren();
    stopPlayer = play(box, video.id, {
      onEnd: () => finish('Finished.'),
      onError: finish,
      onWatch: (seconds) => saveHistory(addWatch(loadHistory(), video, seconds, new Date())),
    });
  }
  const suggestions = pickSuggestions([...feed.videos.values()], settings, video.id);
  main.replaceChildren(el('div', { className: 'watch' },
    el('a', { className: 'home', href: '#/' },
      el('img', { src: 'icons/home.svg', alt: '' }), 'Home'),
    el('article', {}, box,
      el('h1', {}, video.title), el('p', { className: 'meta' }, video.channelTitle)),
    el('ul', { className: 'suggestions', 'aria-label': 'More starred videos' }, ...suggestions.map(card))));
  start();
}

function pinInput(id) {
  return el('input', { id, type: 'password', inputmode: 'numeric', autocomplete: 'off', maxLength: 8 });
}

// Asks for the PIN, then calls onUnlock.
function renderLock(id, onUnlock) {
  const message = el('p', { role: 'alert', className: 'error' });
  const input = pinInput('unlock');
  const button = el('button', { type: 'submit' }, 'Unlock');
  main.replaceChildren(el('div', { className: 'settings' },
    el('h1', {}, 'Locked for parents'),
    el('form', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (button.disabled) return;
        button.disabled = true;
        try {
          const { ok, record } = await checkPin(settings.pin, input.value);
          settings.pin = record;
          save(settings);
          if (id !== renderId) return;
          if (ok) {
            onUnlock();
            return;
          }
          const wait = Math.ceil((record.lockedUntil - Date.now()) / 1000);
          message.textContent = wait > 0
            ? `Too many wrong tries. Try again in ${wait} seconds.` : 'Wrong PIN.';
        } catch {
          message.textContent = 'The PIN could not be checked. Open the app over https or on localhost.';
        }
        button.disabled = false;
        input.value = '';
        input.focus();
      },
    },
    el('label', { htmlFor: 'unlock' }, 'Parent PIN'),
    el('div', { className: 'row' }, input, button)),
    message));
  input.focus();
}

function renderHistory() {
  const now = new Date();
  const entries = prune(loadHistory(), now);
  const dayName = (day) => new Date(`${day}T00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const time = (ms) => new Date(ms).toLocaleTimeString(undefined, { timeStyle: 'short' });

  main.replaceChildren(el('div', { className: 'settings' },
    el('h1', {}, 'History'),
    el('p', { className: 'totals' },
      'Today: ', el('strong', {}, formatWatchTime(totalSince(entries, 1, now))),
      ' · Last 7 days: ', el('strong', {}, formatWatchTime(totalSince(entries, 7, now)))),
    el('p', { className: 'meta' }, `Counts the time videos were playing on this device. Kept for ${KEEP_DAYS} days.`),
    ...(entries.length ? groupByDay(entries).map((d) => el('section', {},
      el('h2', {}, dayName(d.day), el('small', {}, `${formatWatchTime(d.seconds)} watched`)),
      el('ul', {}, ...d.entries.map((e) => el('li', {},
        el('a', { className: 'watched', href: `#/watch/${e.id}` },
          el('span', { className: 'thumb' }, el('img', { src: e.thumb, alt: '', loading: 'lazy' })),
          el('span', {}, el('span', { className: 'title' }, e.title),
            el('small', {}, `${e.channelTitle} · ${formatWatchTime(e.seconds)} · last at ${time(e.last)}`))))))))
      : [el('section', {}, el('p', {}, 'No videos watched yet.'))]),
    el('button', {
      type: 'button', hidden: !entries.length,
      onclick: () => {
        if (!confirm('Delete all viewing history on this device?')) return;
        saveHistory([]);
        renderHistory();
      },
    }, 'Clear history')));
}

// Offers to replace this device's settings with those from a setup link.
function renderSetup(text) {
  const data = unpackSettings(text);
  if (!data) {
    main.replaceChildren(el('section', { className: 'empty' },
      el('h1', {}, 'This setup link is incomplete'),
      el('p', {}, 'Copy it again from Settings on the other device, and open the whole link.'),
      el('a', { className: 'button', href: '#/' }, 'Back to videos')));
    return;
  }
  const apply = () => {
    // Keep this device's PIN if the link does not carry one.
    Object.assign(settings, data, { pin: data.pin ?? settings.pin });
    save(settings);
    resetFeed();
    location.replace('#/');
  };
  main.replaceChildren(el('section', { className: 'empty' },
    el('h1', {}, 'Set up this device?'),
    el('p', {}, "This replaces this device's API key, filters and starred list with:"),
    el('ul', {}, ...(data.sources.length
      ? data.sources.map((s) => el('li', {}, s.title)) : [el('li', {}, 'No channels or playlists')])),
    el('p', {}, data.pin ? 'The parent PIN from the other device will be used.' : 'The link has no parent PIN.'),
    el('div', { className: 'choices' },
      el('button', { type: 'submit', onclick: apply }, 'Set up this device'),
      el('a', { className: 'button plain', href: '#/' }, 'Cancel'))));
}

function renderSettings() {
  const message = el('p', { role: 'status' });
  const list = el('ul', { className: 'sources' });
  const say = (text, isError = false) => {
    message.textContent = text;
    message.className = isError ? 'error' : 'status';
  };

  const drawList = () => list.replaceChildren(...(settings.sources.length
    ? settings.sources.map((s) => el('li', {},
      el('span', {}, s.title, el('small', {}, s.type === 'channel' ? 'Channel' : 'Playlist')),
      el('button', {
        type: 'button', 'aria-label': `Remove ${s.title}`,
        onclick: () => {
          settings.sources = settings.sources.filter((x) => x.id !== s.id);
          save(settings);
          resetFeed();
          drawList();
          say(`Removed ${s.title}.`);
        },
      }, 'Remove')))
    : [el('li', { className: 'none' }, 'No channels or playlists yet.')]));

  const keyInput = el('input', { id: 'key', type: 'password', autocomplete: 'off', value: settings.apiKey });
  const sourceInput = el('input', { id: 'source', placeholder: '@handle or YouTube link', autocomplete: 'off' });
  const addButton = el('button', { type: 'submit' }, 'Star');

  const addSource = async (e) => {
    e.preventDefault();
    if (!settings.apiKey) return say('Save your API key first.', true);
    const parsed = parseSource(sourceInput.value);
    if (!parsed) return say('Enter an @handle, a channel link or a playlist link.', true);
    addButton.disabled = true;
    say('Looking it up…');
    try {
      const source = await resolveSource(settings.apiKey, parsed);
      if (settings.sources.some((s) => s.id === source.id)) {
        say(`${source.title} is already starred.`);
      } else {
        settings.sources = [...settings.sources, source];
        save(settings);
        resetFeed();
        drawList();
        say(`Starred ${source.title}.`);
      }
      sourceInput.value = '';
    } catch (err) {
      say(err.message, true);
    } finally {
      addButton.disabled = false;
    }
  };

  const toggle = (name, label, hint) => el('label', { className: 'toggle' },
    el('input', {
      type: 'checkbox', checked: settings[name],
      onchange: (e) => { settings[name] = e.target.checked; save(settings); },
    }),
    el('span', {}, label, el('small', {}, hint)));

  const newPin = pinInput('pin');
  const repeatPin = pinInput('pin2');
  const removePin = el('button', {
    type: 'button', hidden: !settings.pin,
    onclick: () => {
      settings.pin = null;
      save(settings);
      removePin.hidden = true;
      say('PIN removed. Anyone can now change these settings.');
    },
  }, 'Remove PIN');
  const savePin = async (e) => {
    e.preventDefault();
    if (!PIN_PATTERN.test(newPin.value)) return say('Use 4 to 8 digits for the PIN.', true);
    if (newPin.value !== repeatPin.value) return say('The two PINs do not match.', true);
    try {
      settings.pin = await createPin(newPin.value);
    } catch {
      return say('A PIN needs the app to be opened over https or on localhost.', true);
    }
    save(settings);
    newPin.value = repeatPin.value = '';
    removePin.hidden = false;
    say('PIN saved. Settings and History lock when you leave this page.');
  };

  const linkBox = el('input', { readOnly: true, hidden: true, 'aria-label': 'Setup link', onfocus: () => linkBox.select() });
  const copyLink = async () => {
    if (!settings.apiKey) return say('Save your API key first.', true);
    const link = `${location.href.split('#')[0]}#/setup/${packSettings(settings)}`;
    try {
      await navigator.clipboard.writeText(link);
      say('Setup link copied. Open it on the other device.');
    } catch {
      linkBox.value = link;
      linkBox.hidden = false;
      linkBox.focus();
      say('Copy the setup link shown below.');
    }
  };

  drawList();
  main.replaceChildren(el('div', { className: 'settings' },
    el('h1', {}, 'Settings'), message,
    el('section', {},
      el('h2', {}, 'Starred channels and playlists'),
      el('form', { onsubmit: addSource },
        el('label', { htmlFor: 'source' }, 'Channel or playlist'),
        el('div', { className: 'row' }, sourceInput, addButton)),
      list),
    el('section', {},
      el('h2', {}, 'Filters'),
      toggle('hideShorts', 'Hide videos of 3 minutes or less', 'Removes Shorts, and any regular video that short.'),
      toggle('hideLive', 'Hide live streams', 'Finished streams still appear as normal videos.')),
    el('section', {},
      el('h2', {}, 'Parent PIN'),
      el('form', { onsubmit: savePin },
        el('label', { htmlFor: 'pin' }, 'New PIN (4 to 8 digits)'),
        el('div', { className: 'row' }, newPin),
        el('label', { htmlFor: 'pin2' }, 'Repeat new PIN'),
        el('div', { className: 'row' }, repeatPin, el('button', { type: 'submit' }, 'Save PIN'))),
      removePin),
    el('section', {},
      el('h2', {}, 'Set up another device'),
      el('p', { className: 'meta' }, 'Copies a link with your API key, starred list, filters and PIN. Send it only to yourself. Later changes need a new link.'),
      el('button', { type: 'button', onclick: copyLink }, 'Copy setup link'),
      el('div', { className: 'row' }, linkBox)),
    el('section', {},
      el('h2', {}, 'YouTube API key'),
      el('form', {
        onsubmit: (e) => {
          e.preventDefault();
          settings.apiKey = keyInput.value.trim();
          save(settings);
          resetFeed();
          say(settings.apiKey ? 'API key saved.' : 'API key removed.');
        },
      },
      el('label', { htmlFor: 'key' }, 'API key'),
      el('div', { className: 'row' }, keyInput, el('button', { type: 'submit' }, 'Save'))),
      el('p', { className: 'meta' }, 'Stored only in this browser and sent only to Google. ',
        el('a', { href: '#/guide' }, 'How to get a free key')))));
}

function route() {
  stopPlayer?.();
  stopPlayer = null;
  const id = ++renderId;
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const guarded = (show) => (settings.pin ? renderLock(id, show) : show());
  if (page === 'settings') guarded(renderSettings);
  else if (page === 'history') guarded(renderHistory);
  else if (page === 'guide') main.replaceChildren(guidePage(el));
  else if (page === 'setup') guarded(() => renderSetup(arg ?? ''));
  else if (page === 'watch' && /^[\w-]{11}$/.test(arg ?? '')) renderWatch(id, arg);
  else renderFeed(id);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
// Another tab changed the settings: reload, so this one cannot save old ones
// over them (which could undo a new PIN).
window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) location.reload();
});
route();
