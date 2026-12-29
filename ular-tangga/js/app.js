import { SIZES, makeBoard, coordOf, jumpAt, cellAfterRoll, cellAfterChallenge } from './board.js';
import { LEVELS, SKILLS, DEFAULT_FAMILY, makeChallenge, nextSkill } from './challenges.js';
import { art } from './art.js';
import { speak, setSound, sfx, hasIndonesianVoice } from './sound.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TOKENS = ['cat-face', 'rabbit-face', 'panda', 'tiger-face', 'dog-face', 'frog'];
const TINTS = ['#ffffff', '#ffe490', '#c9e6ff', '#ffd0d3'];
const SETTINGS_KEY = 'ular-tangga:settings';
const GAME_KEY = 'ular-tangga:game';

// ---------- Penyimpanan (hanya di browser ini) ----------
const load = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

const saved = load(SETTINGS_KEY) || {};
const settings = {
  sound: saved.sound ?? true,
  tries: saved.tries ?? 2,
  size: SIZES.includes(saved.size) ? saved.size : 5,
  players: saved.players?.length ? saved.players : [{ name: 'Adik', token: 'cat-face' }, { name: 'Ibu', token: 'rabbit-face' }],
  skills: Object.fromEntries(SKILLS.map(s => [s.id, { on: true, level: 0, ...saved.skills?.[s.id] }])),
  family: DEFAULT_FAMILY.map(m => ({ ...m, ...saved.family?.find(f => f.id === m.id) })),
};
const saveSettings = () => save(SETTINGS_KEY, settings);

let game = load(GAME_KEY); // { size, players: [{ name, token, cell }], turn, dice, winner }
let board;
let busy = false;
let lastSkill = '';

// ---------- Papan ----------
const centre = cell => { const [c, r] = coordOf(board.size, cell); return [c * 100 + 50, (board.size - 1 - r) * 100 + 50]; };

function snakePath({ from, to }) {
  const [x1, y1] = centre(from);
  const [x2, y2] = centre(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [nx, ny] = [-(y2 - y1) / length, (x2 - x1) / length];
  const waves = Math.max(1, Math.round(length / 170));
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const swing = Math.sin(t * Math.PI * 2 * waves) * 17 * Math.sin(Math.PI * t) ** 0.5;
    return [x1 + (x2 - x1) * t + nx * swing, y1 + (y2 - y1) * t + ny * swing];
  });
}

function drawSnake(jump, i) {
  const [base, dark, dots] = [['#7d35c4', '#55208c', '#ffcf33'], ['#e0562b', '#97310f', '#ffe490'], ['#0f8f8a', '#075b58', '#ffd0d3'], ['#d6367e', '#8d1b4e', '#c9e6ff']][i % 4];
  const pts = snakePath(jump);
  const side = (sign, grow) => pts.map(([x, y], n) => {
    const a = pts[Math.max(0, n - 1)];
    const b = pts[Math.min(40, n + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const w = (n < 4 ? 12 : 13 * (1 - (n / 40) ** 2.5) + 1.5) + grow;
    return [x - sign * (b[1] - a[1]) / d * w, y + sign * (b[0] - a[0]) / d * w];
  });
  const body = grow => `M${[...side(1, grow), ...side(-1, grow).reverse()].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z`;
  const angle = Math.atan2(pts[0][1] - pts[4][1], pts[0][0] - pts[4][0]) * 180 / Math.PI + 90;
  return `<g stroke-linejoin="round"><path d="${body(4)}" fill="${dark}"/><path d="${body(0)}" fill="${base}"/>
    ${pts.filter((_, n) => n > 4 && n < 34 && n % 4 === 0).map(([x, y], n) => `<circle cx="${x}" cy="${y}" r="${6 - n * 0.4}" fill="${dots}"/>`).join('')}
    <g transform="translate(${pts[0]}) rotate(${angle})">
      <path d="M0-20V-36M0-36l-6-8M0-36l6-8" stroke="#d62a24" stroke-width="4" stroke-linecap="round" fill="none"/>
      <ellipse rx="22" ry="25" fill="${dark}"/><ellipse rx="18.5" ry="21.5" fill="${base}"/>
      <circle cx="-9" cy="-5" r="7.5" fill="#fff"/><circle cx="9" cy="-5" r="7.5" fill="#fff"/><circle cx="-8" cy="-6" r="3.8" fill="#1c1a1f"/><circle cx="8" cy="-6" r="3.8" fill="#1c1a1f"/>
      <path d="M-8 9q8 8 16 0" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
    </g></g>`;
}

function drawLadder({ from, to }) {
  const [x1, y1] = centre(from);
  const [x2, y2] = centre(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const rungs = Math.round(length / 27);
  const lines = Array.from({ length: rungs }, (_, i) => `M${(i + 0.5) * length / rungs}-17v34`).join('');
  return `<g transform="translate(${x1} ${y1}) rotate(${angle})" stroke-linecap="round" fill="none">
    <path d="M-8-17H${length + 8}M-8 17H${length + 8}${lines}" stroke="#6b3a12" stroke-width="13"/>
    <path d="${lines}" stroke="#ffb74a" stroke-width="7"/><path d="M-8-17H${length + 8}M-8 17H${length + 8}" stroke="#e88a1c" stroke-width="7"/></g>`;
}

function drawBoard() {
  const size = game?.size || settings.size;
  board = makeBoard(size);
  const tiles = [];
  const numbers = []; // digambar paling atas supaya tidak tertutup ular atau tangga
  for (let r = size - 1; r >= 0; r--) for (let c = 0; c < size; c++) {
    const n = r * size + 1 + (r % 2 ? size - 1 - c : c);
    tiles.push(`<div class="tile${n === board.last ? ' end' : ''}" style="background:${TINTS[(c + r * 3) % 4]}"></div>`);
    numbers.push(`<text x="${c * 100 + 9}" y="${(size - 1 - r) * 100 + 30}"${n === board.last ? ' class="end"' : ''}>${n}</text>`);
  }
  $('board').style.setProperty('--n', size);
  $('board').innerHTML = `<div id="tiles" style="grid:repeat(${size},minmax(0,1fr))/repeat(${size},minmax(0,1fr))">${tiles.join('')}</div>
    <svg viewBox="0 0 ${size * 100} ${size * 100}" aria-hidden="true">${board.ladders.map(drawLadder).join('')}${board.snakes.map(drawSnake).join('')}<g class="numbers">${numbers.join('')}</g></svg>
    ${(game?.players || settings.players).map((p, i) => `<div class="token" id="token-${i}">${art(p.token)}</div>`).join('')}`;
  placeTokens();
}

function setToken(i, [x, y]) {
  const token = $(`token-${i}`);
  token.style.left = `${x / board.size}%`;
  token.style.top = `${y / board.size}%`;
}

// Pion yang berbagi petak digeser sedikit agar semuanya terlihat.
function placeTokens() {
  const players = game?.players || settings.players.map(() => ({ cell: 1 }));
  players.forEach((p, i) => {
    const here = players.map((q, n) => (q.cell === p.cell ? n : -1)).filter(n => n >= 0);
    const [x, y] = centre(p.cell);
    const offsets = [[-15, 0], [17, 8], [-12, 22], [20, 28]];
    const [dx, dy] = here.length > 1 ? offsets[here.indexOf(i)] : [0, 8];
    setToken(i, [x + dx, y + dy]);
    $(`token-${i}`).classList.toggle('turn', Boolean(game) && game.turn === i);
  });
}

function glide(i, points, ms) {
  if (calm.matches) { setToken(i, points.at(-1)); return wait(300); }
  return new Promise(done => {
    const start = performance.now();
    requestAnimationFrame(function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      const at = t * (points.length - 1);
      const n = Math.min(points.length - 2, Math.floor(at));
      const mix = k => points[n][k] + (points[n + 1][k] - points[n][k]) * (at - n);
      setToken(i, [mix(0), mix(1)]);
      if (t < 1) requestAnimationFrame(frame); else done();
    });
  });
}

const hopPoints = (a, b) => {
  const [p, q] = [centre(a), centre(b)];
  return Array.from({ length: 9 }, (_, i) => [p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8 - Math.sin(Math.PI * i / 8) * 30]);
};

// ---------- Giliran ----------
const say = (text, options) => { $('status').textContent = text; speak(text, options); };

function setBusy(value) {
  busy = value;
  $('open-settings').disabled = value;
}

async function rollDice() {
  if (busy || !game || game.winner != null) return;
  setBusy(true);
  const i = game.turn;
  const player = game.players[i];
  const dice = 1 + Math.floor(Math.random() * 6);
  renderPanel({ rolling: true });
  sfx.dice();
  for (let n = 0; n < 6; n++) { $('die').innerHTML = pips(1 + Math.floor(Math.random() * 6)); await wait(110); }
  game.dice = dice;
  renderPanel();
  say(`${player.name} dapat ${dice}!`);
  await wait(900);

  const target = cellAfterRoll(board, player.cell, dice);
  for (let step = 1; player.cell < target; step++) {
    sfx.hop(step);
    await glide(i, hopPoints(player.cell, player.cell + 1), 320);
    player.cell += 1;
    await wait(110);
  }

  const jump = jumpAt(board, player.cell);
  if (jump) await runJump(i, player, jump);

  if (player.cell === board.last) {
    game.winner = i;
    celebrate();
    say(`Hore! ${player.name} sampai di garis akhir! ${player.name} menang!`, { queue: true });
  } else {
    game.turn = (i + 1) % game.players.length;
    if (game.players.length > 1) say(`Sekarang giliran ${game.players[game.turn].name}.`, { queue: true });
  }
  save(GAME_KEY, game);
  setBusy(false);
  placeTokens();
  renderPanel();
  $('roll')?.focus({ preventScroll: true });
}

async function runJump(i, player, jump) {
  const ladder = jump.type === 'ladder';
  const path = ladder ? [centre(jump.from), centre(jump.to)] : snakePath(jump);
  const back = [...path].reverse();
  say(ladder ? 'Wah, ada tangga! Naik!' : 'Ups, ada ular! Meluncur turun!');
  ladder ? sfx.up() : sfx.down();
  await glide(i, path, 1200);
  await wait(700);

  const success = await askChallenge(jump);
  const cell = cellAfterChallenge(jump, success);
  if (cell === jump.from) {
    ladder ? sfx.down() : sfx.up();
    await glide(i, back, 1200);
  }
  player.cell = cell;
}

// ---------- Tantangan ----------
const SHAPE_PATHS = {
  lingkaran: '<circle cx="50" cy="50" r="42"/>', persegi: '<path d="M12 12h76v76H12z"/>', segitiga: '<path d="M50 10 94 88H6z"/>',
  bintang: '<path d="m50 5 13 30 33 3-25 22 8 33-29-17-29 17 8-33L4 38l33-3z"/>', hati: '<path d="M50 90C-20 45 15-5 50 25 85-5 120 45 50 90z"/>',
  oval: '<ellipse cx="50" cy="50" rx="46" ry="28"/>', 'belah ketupat': '<path d="M50 4 86 50 50 96 14 50z"/>', 'persegi panjang': '<path d="M4 25h92v50H4z"/>',
};

function face(o) {
  if (o.photo) return `<img src="${esc(o.photo)}" alt="">`;
  if (o.art) return o.size ? `<span style="width:${o.size}%;height:${o.size}%">${art(o.art)}</span>` : art(o.art);
  if (o.color) return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 78q-9 9 0 20" fill="none" stroke="#2a1745" stroke-width="3"/><path d="M50 3C25 3 15 21 15 37c0 20 20 37 35 37s35-17 35-37C85 21 75 3 50 3zM43 80l7-9 7 9z" fill="${o.color}" stroke="#2a1745" stroke-width="3" stroke-linejoin="round"/><path d="M29 34q1-13 12-18" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/></svg>`;
  if (o.shape) return `<svg viewBox="0 0 100 100" fill="#d62a24" aria-hidden="true">${SHAPE_PATHS[o.shape]}</svg>`;
  return o.blank ? '?' : String(o.num);
}

function askChallenge(jump) {
  const ladder = jump.type === 'ladder';
  lastSkill = nextSkill(settings.skills, lastSkill);
  const c = makeChallenge(lastSkill, settings.skills[lastSkill].level, { family: settings.family });
  const box = $('challenge');
  let left = settings.tries;
  let placed = 0;
  const stars = () => Array.from({ length: settings.tries }, (_, i) => `<span class="${i < left ? '' : 'gone'}">${art('star')}</span>`).join('');

  box.className = jump.type;
  box.innerHTML = `
    <div class="why"><span>${ladder ? 'Tangga: jawab dengan benar supaya tetap di atas.' : 'Ular: jawab dengan benar supaya naik lagi.'}</span>
      ${c.kind === 'act' ? '' : `<span class="stars" id="stars" role="img" aria-label="Kesempatan">${stars()}</span>`}</div>
    <div class="ask"><h2 id="ch-prompt">${esc(c.prompt)}</h2><button type="button" id="again">Dengar lagi</button></div>
    ${c.stimulus ? `<div class="stim">${c.stimulus.map(o => `<span class="${o.blank ? 'blank' : ''}">${face(o)}</span>`).join('')}</div>` : ''}
    ${c.kind === 'order' ? `<div class="slots" aria-hidden="true">${c.options.map(() => '<span></span>').join('')}</div>` : ''}
    ${c.kind === 'act'
      ? `<div class="act">${art(c.art)}</div><p class="hint" style="text-align:center">Orang tua yang menilai, ya.</p><div class="judge"><button type="button" data-judge="0">Belum bisa</button><button type="button" class="yes" data-judge="1">Bisa!</button></div>`
      : `<div class="opts n${c.options.length}">${c.options.map((o, i) => `<button type="button" class="opt" data-i="${i}" aria-label="${esc(o.label)}">${face(o)}</button>`).join('')}</div>`}
    <p class="result" id="result" role="status"></p>`;
  box.showModal();
  speak(c.prompt, { queue: true });

  return new Promise(resolve => {
    const buttons = [...box.querySelectorAll('.opt, [data-judge]')];
    async function finish(success) {
      buttons.forEach(b => { b.disabled = true; });
      if (!success) buttons.forEach(b => { if (b.dataset.i && c.options[b.dataset.i].ok) b.classList.add('right'); });
      const text = success
        ? (ladder ? 'Hebat! Kamu tetap di atas!' : 'Hebat! Kamu naik lagi!')
        : (ladder ? 'Belum tepat, kita turun dulu. Nanti coba lagi, ya!' : 'Belum tepat, tidak apa-apa. Ayo lanjut!');
      $('result').textContent = text;
      success ? sfx.good() : sfx.bad();
      speak(text);
      await wait(success ? 2200 : 3200);
      box.close();
      resolve(success);
    }
    box.onclick = e => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      if (button.id === 'again') return speak(c.prompt);
      if (button.dataset.judge) return finish(button.dataset.judge === '1');
      const option = c.options[button.dataset.i];
      if (c.kind === 'order' ? option.rank === placed : option.ok) {
        if (c.kind === 'choice') { button.classList.add('right'); return finish(true); }
        const slot = box.querySelectorAll('.slots > span')[placed++];
        slot.innerHTML = face(option);
        slot.className = 'full';
        button.classList.add('used');
        button.disabled = true;
        sfx.hop(placed);
        if (placed === c.options.length) return finish(true);
        if (option.num != null) speak(option.label);
        return;
      }
      left -= 1;
      $('stars').innerHTML = stars();
      if (left <= 0) return finish(false);
      sfx.bad();
      button.classList.remove('wrong');
      void button.offsetWidth;
      button.classList.add('wrong');
      if (c.kind === 'choice') button.disabled = true;
      else setTimeout(() => button.classList.remove('wrong'), 500);
      $('result').textContent = 'Coba lagi, ya!';
      speak(`Coba lagi, ya! ${c.prompt}`);
    };
  });
}
// Tantangan tidak bisa ditutup dengan tombol Esc atau Kembali.
$('challenge').addEventListener('cancel', e => e.preventDefault());
$('challenge').addEventListener('keydown', e => { if (e.key === 'Escape') e.preventDefault(); });

// ---------- Panel samping ----------
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pips = n => Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'p' : ''}"></i>`).join('');
const segment = (name, items, current) => `<div class="seg">${items.map(([value, label]) => `<label><input type="radio" name="${name}" id="${name}-${value}" value="${value}" ${value === current ? 'checked' : ''}>${label}</label>`).join('')}</div>`;
const commonLevel = () => { const levels = new Set(SKILLS.map(s => settings.skills[s.id].level)); return levels.size === 1 ? [...levels][0] : null; };
const levelItems = LEVELS.map((label, i) => [i, label]);
const setAllLevels = level => SKILLS.forEach(s => { settings.skills[s.id].level = level; });

function renderPanel({ rolling = false } = {}) {
  $('game').classList.toggle('setup', !game);
  if (!game) return renderSetup();
  if (game.winner != null) {
    const p = game.players[game.winner];
    $('panel').innerHTML = `<div class="players win"><div class="cup">${art('trophy')}</div><h2>${esc(p.name)} menang!</h2><p>Semua pemain hebat hari ini.</p></div>
      <button type="button" class="main" id="replay">Main lagi</button><button type="button" class="add" id="new-game">Ganti pemain atau papan</button>`;
    return;
  }
  const now = game.players[game.turn];
  $('panel').innerHTML = `
    <div class="turn-title"><div class="face">${art(now.token)}</div><h2>Giliran ${esc(now.name)}</h2></div>
    <button type="button" class="roll" id="roll" ${busy ? 'disabled' : ''}><span class="die ${rolling ? 'rolling' : ''}" id="die">${pips(game.dice || 1)}</span>${busy ? `Dadu: ${rolling ? '...' : game.dice}` : 'Lempar dadu'}</button>
    <div class="players">${game.players.map((p, i) => `<div class="player ${i === game.turn ? 'now' : ''}"><div class="face">${art(p.token)}</div><b>${esc(p.name)}</b><span>Petak ${p.cell}</span></div>`).join('')}</div>
    <button type="button" class="add" id="new-game" ${busy ? 'disabled' : ''}>Permainan baru</button>`;
}

function renderSetup() {
  $('panel').innerHTML = `
    <h2>Siapa yang main?</h2>
    <div class="players">${settings.players.map((p, i) => `<div class="player">
      <button type="button" class="face" data-token="${i}" aria-label="Ganti gambar pemain ${i + 1}">${art(p.token)}</button>
      <input type="text" id="player-${i}" data-player="${i}" maxlength="14" value="${esc(p.name)}" aria-label="Nama pemain ${i + 1}" autocomplete="off">
      ${settings.players.length > 1 ? `<button type="button" class="off" data-remove="${i}" aria-label="Hapus pemain ${i + 1}">×</button>` : ''}</div>`).join('')}
      ${settings.players.length < 4 ? '<button type="button" class="add" id="add-player">Tambah pemain</button>' : ''}</div>
    <fieldset><legend>Ukuran papan</legend>${segment('size', SIZES.map(s => [s, `${s * s} petak`]), settings.size)}</fieldset>
    <fieldset><legend>Tingkat tantangan</legend>${segment('level', levelItems, commonLevel())}
      ${commonLevel() === null ? '<p class="hint">Tingkatnya berbeda-beda, sesuai pilihan di Atur tantangan.</p>' : ''}</fieldset>
    <button type="button" class="main" id="start">Mulai main</button>`;
}

function startGame(players) {
  game = { size: settings.size, players: players.map((p, i) => ({ name: p.name.trim() || `Pemain ${i + 1}`, token: p.token, cell: 1 })), turn: 0, dice: 0, winner: null };
  save(GAME_KEY, game);
  drawBoard();
  renderPanel();
  say(`Ayo main! Giliran ${game.players[0].name}.`);
  scrollTo({ top: 0 });
}

function celebrate() {
  sfx.win();
  $('confetti').innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#d62a24', '#1d4fb8', '#1f7f45', '#7d35c4', '#fff'][i % 5]};animation-delay:${Math.random() * 1.2}s"></i>`).join('');
  setTimeout(() => { $('confetti').innerHTML = ''; }, 4500);
}

$('panel').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  if (b.id === 'roll') return rollDice();
  if (b.id === 'start') return startGame(settings.players);
  if (b.id === 'replay') return startGame(game.players);
  if (b.id === 'new-game') {
    // Dua ketukan, supaya anak tidak menghapus permainan tanpa sengaja.
    if (game.winner == null && !b.dataset.sure) {
      b.dataset.sure = '1';
      b.textContent = 'Ketuk lagi untuk berhenti';
      setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Permainan baru'; } }, 3000);
      return;
    }
    game = null;
    save(GAME_KEY, null);
  } else {
    const free = TOKENS.filter(t => !settings.players.some(p => p.token === t));
    if (b.id === 'add-player') settings.players.push({ name: ['Adik', 'Ibu', 'Ayah', 'Kakak'].find(n => !settings.players.some(p => p.name === n)) || '', token: free[0] });
    if (b.dataset.remove) settings.players.splice(+b.dataset.remove, 1);
    if (b.dataset.token) {
      const p = settings.players[b.dataset.token];
      const from = TOKENS.indexOf(p.token);
      p.token = [...TOKENS.slice(from + 1), ...TOKENS.slice(0, from)].find(t => free.includes(t));
    }
    saveSettings();
  }
  drawBoard();
  renderPanel();
  if (b.dataset.token) $('panel').querySelector(`[data-token="${b.dataset.token}"]`).focus();
});
$('panel').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.player) settings.players[el.dataset.player].name = el.value;
  if (el.name === 'size') { settings.size = +el.value; drawBoard(); }
  if (el.name === 'level') { setAllLevels(+el.value); renderPanel(); $(`level-${el.value}`).focus(); }
  saveSettings();
});

// ---------- Pengaturan orang tua ----------
const memberPicture = m => (m.photo ? `<img src="${esc(m.photo)}" alt="">` : art(m.art));

function renderSettings() {
  $('settings').innerHTML = `
    <div class="bar"><h2 id="set-title">Atur tantangan</h2><button type="button" id="close-settings">Selesai</button></div>
    ${hasIndonesianVoice() === false ? '<p class="hint">Perangkat ini belum punya suara Bahasa Indonesia, jadi soal mungkin tidak terbaca dengan benar. Tambahkan lewat pengaturan text-to-speech perangkat, atau bacakan soalnya untuk anak.</p>' : ''}
    <fieldset><legend>Tingkat untuk semua tantangan</legend>${segment('all', levelItems, commonLevel())}</fieldset>
    <fieldset><legend>Kesempatan menjawab</legend>${segment('tries', [[1, '1 kali'], [2, '2 kali'], [3, '3 kali']], settings.tries)}</fieldset>
    <section><h3>Jenis tantangan</h3><p class="hint" id="skill-note">Matikan yang belum cocok, dan pilih tingkat masing-masing.</p><div class="skills">${SKILLS.map(s => {
      const { on, level } = settings.skills[s.id];
      return `<div class="skill ${on ? '' : 'no'}" id="skill-${s.id}"><div class="pic">${art(s.art)}</div><div><h3>${s.name}</h3><p>${s.about[level]}</p></div>
        <input type="checkbox" role="switch" class="switch" id="on-${s.id}" data-skill="${s.id}" ${on ? 'checked' : ''} aria-label="${s.name}">${segment(`lv-${s.id}`, levelItems, level)}</div>`;
    }).join('')}</div></section>
    <section><h3>Keluarga kita</h3><p class="hint" id="family-note">Isi nama dan foto supaya anak mengenali keluarganya sendiri. Semuanya hanya disimpan di browser ini. Nama dipakai di tingkat Sedang.</p>
      <div class="family">${settings.family.map((m, i) => `<div class="member"><div class="pic">${memberPicture(m)}</div>
        <input type="text" id="name-${m.id}" data-name="${i}" maxlength="20" value="${esc(m.name)}" placeholder="Nama ${m.role}" aria-label="Nama ${m.role}" autocomplete="off">
        <input type="checkbox" role="switch" class="switch" id="fam-${m.id}" data-member="${i}" ${m.on ? 'checked' : ''} aria-label="Pakai ${m.role}">
        <div class="photo"><label>${m.photo ? 'Ganti foto' : `Foto ${m.role}`}<input type="file" id="photo-${m.id}" accept="image/*" data-photo="${i}" aria-label="Foto ${m.role}"></label>
        ${m.photo ? `<button type="button" data-unphoto="${i}">Hapus foto</button>` : ''}</div></div>`).join('')}</div></section>`;
}

function rerenderSettings(focusId) {
  const top = $('settings').scrollTop;
  renderSettings();
  $('settings').scrollTop = top;
  $(focusId)?.focus({ preventScroll: true });
}

// Foto dipotong persegi dan diperkecil agar muat di penyimpanan browser.
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = Object.assign(document.createElement('canvas'), { width: 240, height: 240 });
    canvas.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 240, 240);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

$('settings').addEventListener('change', async e => {
  const el = e.target;
  const d = el.dataset;
  if (el.name === 'all') setAllLevels(+el.value);
  else if (el.name === 'tries') settings.tries = +el.value;
  else if (el.name?.startsWith('lv-')) settings.skills[el.name.slice(3)].level = +el.value;
  else if (d.skill) {
    if (!el.checked && SKILLS.filter(s => settings.skills[s.id].on).length === 1) {
      el.checked = true;
      $('skill-note').textContent = 'Minimal satu jenis tantangan harus menyala.';
      return $('skill-note').scrollIntoView({ block: 'center' });
    }
    settings.skills[d.skill].on = el.checked;
  } else if (d.member) {
    if (!el.checked && settings.family.filter(m => m.on).length === 2) {
      el.checked = true;
      $('family-note').textContent = 'Minimal dua anggota keluarga harus menyala.';
      return $('family-note').scrollIntoView({ block: 'center' });
    }
    settings.family[d.member].on = el.checked;
  } else if (d.photo && el.files[0]) {
    const member = settings.family[d.photo];
    const before = member.photo;
    let problem = '';
    try {
      member.photo = await shrinkPhoto(el.files[0]);
      if (!saveSettings()) { member.photo = before; problem = 'Penyimpanan browser penuh, jadi foto tidak bisa disimpan.'; }
    } catch { problem = 'Foto itu tidak bisa dibuka. Coba foto JPG atau PNG.'; }
    rerenderSettings(el.id);
    if (problem) { $('family-note').textContent = problem; $('family-note').scrollIntoView({ block: 'center' }); }
    return;
  } else return;
  saveSettings();
  rerenderSettings(el.id);
});
$('settings').addEventListener('input', e => {
  if (e.target.dataset.name) { settings.family[e.target.dataset.name].name = e.target.value; saveSettings(); }
});
$('settings').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.id === 'close-settings') $('settings').close();
  if (b?.dataset.unphoto) { const m = settings.family[b.dataset.unphoto]; m.photo = ''; saveSettings(); rerenderSettings(`photo-${m.id}`); }
});
$('settings').addEventListener('close', () => { if (!game) renderPanel(); });
$('open-settings').addEventListener('click', () => { renderSettings(); $('settings').showModal(); $('settings').scrollTop = 0; });

function showSound() {
  $('sound').textContent = settings.sound ? 'Suara nyala' : 'Suara mati';
  $('sound').setAttribute('aria-pressed', settings.sound);
  setSound(settings.sound);
}
$('sound').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); showSound(); });

hasIndonesianVoice(); // meminta browser mulai memuat daftar suara
if (!game?.players?.length || !SIZES.includes(game.size)) game = null;
showSound();
drawBoard();
renderPanel();
