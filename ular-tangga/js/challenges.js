// Semua tantangan. Fungsi di sini murni (tanpa DOM) supaya mudah diuji.
// Hasil: { skill, prompt, kind: 'choice' | 'order' | 'act', options, stimulus?, art? }
// choice: satu pilihan atau lebih punya ok: true. order: options punya rank 0..n-1.

export const LEVELS = ['Mudah', 'Sedang', 'Sulit'];

export const SKILLS = [
  { id: 'angka', name: 'Mengurutkan angka', art: 'input-numbers', about: ['Urutkan 1 sampai 3', 'Urutkan 1 sampai 5', 'Urutkan 5 angka acak dari 1 sampai 10'] },
  { id: 'hitung', name: 'Menghitung benda', art: 'red-apple', about: ['1 sampai 3 benda', '1 sampai 5 benda', '4 sampai 10 benda'] },
  { id: 'warna', name: 'Warna', art: 'artist-palette', about: ['3 pilihan warna dasar', '4 pilihan dari 8 warna', '6 pilihan dari 11 warna'] },
  { id: 'benda', name: 'Nama benda', art: 'soccer-ball', about: ['Cari benda, 3 pilihan', 'Cari benda, 4 pilihan', 'Tebak benda dari kegunaannya'] },
  { id: 'keluarga', name: 'Keluarga', art: 'woman', about: ['Cari ayah, ibu, dan lainnya', 'Kenali nama anggota keluarga', 'Hubungan keluarga: ibunya Ayah siapa?'] },
  { id: 'hewan', name: 'Hewan', art: 'cat-face', about: ['Cari hewan, 3 pilihan', 'Tebak hewan dari suaranya', 'Tebak hewan dari cirinya'] },
  { id: 'bentuk', name: 'Bentuk', art: 'star', about: ['Lingkaran, persegi, segitiga', 'Ditambah bintang dan hati', 'Ditambah oval, belah ketupat, persegi panjang'] },
  { id: 'ukuran', name: 'Besar dan kecil', art: 'elephant', about: ['Pilih dari 2 ukuran', 'Paling besar atau paling kecil dari 3', 'Urutkan 4 benda dari yang kecil'] },
  { id: 'pola', name: 'Mencocokkan dan pola', art: 'watermelon', about: ['Cari gambar yang sama', 'Lanjutkan pola selang-seling', 'Lanjutkan pola 3 gambar'] },
  { id: 'gerak', name: 'Bergerak dan bicara', art: 'woman-dancing', about: ['Tepuk tangan, pegang hidung', 'Lompat 3 kali, sebut nama', 'Berdiri satu kaki, bernyanyi'] },
];

export const COLORS = [
  { name: 'merah', hex: '#e3262e' }, { name: 'kuning', hex: '#ffd21a' }, { name: 'biru', hex: '#1f6be0' }, { name: 'hijau', hex: '#1f9d45' },
  { name: 'oranye', hex: '#ff8208' }, { name: 'ungu', hex: '#7d35c4' }, { name: 'putih', hex: '#ffffff' }, { name: 'hitam', hex: '#1c1a1f' },
  { name: 'merah muda', hex: '#ff8fc0' }, { name: 'cokelat', hex: '#85502a' }, { name: 'abu-abu', hex: '#9b9ba3' },
];

const THINGS = [
  ['red-apple', 'apel'], ['banana', 'pisang'], ['automobile', 'mobil'], ['house', 'rumah'], ['soccer-ball', 'bola'],
  ['closed-book', 'buku'], ['umbrella', 'payung'], ['key', 'kunci'], ['bed', 'tempat tidur'], ['spoon', 'sendok'],
  ['chair', 'kursi'], ['scissors', 'gunting'], ['toothbrush', 'sikat gigi'], ['mantelpiece-clock', 'jam'], ['balloon', 'balon'],
  ['running-shoe', 'sepatu'], ['t-shirt', 'baju'], ['pencil', 'pensil'], ['airplane', 'pesawat'], ['bus', 'bus'],
].map(([art, name]) => ({ art, name }));

const USES = [
  ['umbrella', 'payung', 'Apa yang kita pakai saat hujan?'], ['bed', 'tempat tidur', 'Di mana kita tidur?'],
  ['spoon', 'sendok', 'Apa yang kita pakai untuk makan sup?'], ['toothbrush', 'sikat gigi', 'Apa yang kita pakai untuk menyikat gigi?'],
  ['key', 'kunci', 'Apa yang kita pakai untuk membuka pintu yang terkunci?'], ['scissors', 'gunting', 'Apa yang kita pakai untuk memotong kertas?'],
  ['pencil', 'pensil', 'Apa yang kita pakai untuk menulis?'], ['running-shoe', 'sepatu', 'Apa yang kita pakai di kaki?'],
  ['airplane', 'pesawat', 'Apa yang bisa terbang di langit dan membawa penumpang?'], ['mantelpiece-clock', 'jam', 'Apa yang menunjukkan waktu?'],
].map(([art, name, ask]) => ({ art, name, ask }));

const ANIMALS = [
  ['cat-face', 'kucing'], ['dog-face', 'anjing'], ['cow-face', 'sapi'], ['rooster', 'ayam'], ['duck', 'bebek'], ['frog', 'katak'],
  ['lion', 'singa'], ['tropical-fish', 'ikan'], ['elephant', 'gajah'], ['giraffe', 'jerapah'], ['monkey', 'monyet'], ['turtle', 'kura-kura'], ['rabbit-face', 'kelinci'],
].map(([art, name]) => ({ art, name }));

const SOUNDS = [
  ['cat-face', 'kucing', 'meong, meong'], ['dog-face', 'anjing', 'guk, guk'], ['cow-face', 'sapi', 'moo, moo'], ['rooster', 'ayam jago', 'kukuruyuk'],
  ['duck', 'bebek', 'kwek, kwek'], ['goat', 'kambing', 'mbek, mbek'], ['lion', 'singa', 'aum, aum'],
].map(([art, name, sound]) => ({ art, name, ask: `Siapa yang bunyinya ${sound}?` }));

const TRAITS = [
  ['bird', 'burung', 'Hewan apa yang punya sayap?'], ['tropical-fish', 'ikan', 'Hewan apa yang punya sirip?'],
  ['elephant', 'gajah', 'Hewan apa yang punya belalai panjang?'], ['giraffe', 'jerapah', 'Hewan apa yang lehernya paling panjang?'],
  ['turtle', 'kura-kura', 'Hewan apa yang punya tempurung?'], ['kangaroo', 'kanguru', 'Hewan apa yang punya kantong di perutnya?'],
  ['zebra', 'zebra', 'Hewan apa yang belang hitam putih?'], ['monkey', 'monyet', 'Hewan apa yang suka memanjat pohon dan makan pisang?'],
].map(([art, name, ask]) => ({ art, name, ask }));

export const SHAPES = ['lingkaran', 'persegi', 'segitiga', 'bintang', 'hati', 'oval', 'belah ketupat', 'persegi panjang'];

const NUMBER_WORDS = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];

const ACTS = [
  [['Tepuk tangan, yuk!', 'clapping-hands'], ['Pegang hidungmu!', 'nose'], ['Lambaikan tanganmu!', 'waving-hand'], ['Pegang telingamu!', 'ear'], ['Kedipkan matamu!', 'eyes']],
  [['Lompat 3 kali!', 'running-shoe'], ['Siapa namamu? Sebutkan!', 'microphone'], ['Angkat kedua tanganmu tinggi-tinggi!', 'raising-hands'], ['Tepuk tangan 4 kali!', 'clapping-hands'], ['Berputar satu kali!', 'woman-dancing']],
  [['Berdiri dengan satu kaki sampai hitungan lima!', 'foot'], ['Nyanyikan satu lagu kesukaanmu!', 'microphone'], ['Berhitung dari 1 sampai 10!', 'input-numbers'], ['Sebutkan 3 warna!', 'artist-palette'], ['Tepuk tangan 2 kali, lalu lompat 3 kali!', 'clapping-hands']],
];

export const DEFAULT_FAMILY = [
  { id: 'ayah', role: 'Ayah', art: 'man', on: true }, { id: 'ibu', role: 'Ibu', art: 'woman', on: true },
  { id: 'kakak', role: 'Kakak', art: 'girl', on: true }, { id: 'adik', role: 'Adik', art: 'boy', on: true },
  { id: 'kakek', role: 'Kakek', art: 'old-man', on: true }, { id: 'nenek', role: 'Nenek', art: 'old-woman', on: true },
  { id: 'paman', role: 'Paman', art: 'man-beard', on: false }, { id: 'bibi', role: 'Bibi', art: 'woman-curly-hair', on: false },
].map(m => ({ name: '', photo: '', ...m }));

const RELATIONS = {
  ayah: 'Siapa suaminya Ibu?', ibu: 'Siapa istrinya Ayah?', kakek: 'Siapa ayahnya Ayah?', nenek: 'Siapa ibunya Ayah?',
  kakak: 'Siapa saudara yang lebih tua?', adik: 'Siapa saudara yang lebih muda?',
};

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

function choose(pool, count, rng, view) {
  const chosen = shuffle(pool, rng).slice(0, count);
  const answer = pick(chosen, rng);
  return { answer, options: chosen.map(item => ({ ...view(item), ok: item === answer })) };
}

// Angka diacak, tetapi tidak pernah langsung tersusun benar.
function scramble(items, rng) {
  const ranked = items.map((item, rank) => ({ ...item, rank }));
  const mixed = shuffle(ranked, rng);
  return mixed.every((item, i) => item.rank === i) ? [...ranked.slice(1), ranked[0]] : mixed;
}

const picture = item => ({ art: item.art, label: item.name });
const findPicture = (pool, count, rng) => {
  const { answer, options } = choose(pool, count, rng, picture);
  return { prompt: answer.ask || `Mana ${answer.name}?`, kind: 'choice', options };
};

const MAKERS = {
  angka(level, rng) {
    const numbers = level === 2 ? shuffle(range(1, 10), rng).slice(0, 5).sort((a, b) => a - b) : range(1, level ? 5 : 3);
    return {
      prompt: level === 2 ? 'Urutkan angka dari yang paling kecil!' : `Urutkan angka dari 1 sampai ${numbers.length}!`,
      kind: 'order', options: scramble(numbers.map(n => ({ num: n, label: NUMBER_WORDS[n] })), rng),
    };
  },
  hitung(level, rng) {
    const [min, max] = [[1, 3], [1, 5], [4, 10]][level];
    const count = pick(range(min, max), rng);
    const thing = pick(THINGS.filter(t => ['red-apple', 'soccer-ball', 'balloon', 'automobile', 'banana'].includes(t.art)), rng);
    const near = shuffle(range(min, max).filter(n => n !== count), rng).sort((a, b) => Math.abs(a - count) - Math.abs(b - count)).slice(0, 2);
    return {
      prompt: `Ada berapa ${thing.name}?`, kind: 'choice', stimulus: Array(count).fill({ art: thing.art }),
      options: [count, ...near].sort((a, b) => a - b).map(n => ({ num: n, label: NUMBER_WORDS[n], ok: n === count })),
    };
  },
  warna(level, rng) {
    const { answer, options } = choose(COLORS.slice(0, [4, 8, 11][level]), [3, 4, 6][level], rng, c => ({ color: c.hex, label: `balon ${c.name}` }));
    return { prompt: `Mana balon warna ${answer.name}?`, kind: 'choice', options };
  },
  benda: (level, rng) => findPicture(level === 2 ? USES : THINGS, level ? 4 : 3, rng),
  hewan: (level, rng) => findPicture([ANIMALS, SOUNDS, TRAITS][level], level ? 4 : 3, rng),
  keluarga(level, rng, family) {
    const members = family.filter(m => m.on);
    const named = members.filter(m => m.name.trim());
    const related = members.filter(m => RELATIONS[m.id]);
    const answer = pick(level === 1 && named.length ? named : level === 2 && related.length ? related : members, rng);
    const byName = level === 1 && answer.name.trim();
    const same = m => byName && m.name.trim().toLowerCase() === answer.name.trim().toLowerCase();
    const others = shuffle(members.filter(m => m !== answer && !same(m)), rng).slice(0, [2, 3, 4][level]);
    return {
      prompt: byName ? `Mana yang namanya ${answer.name.trim()}?` : level === 2 && RELATIONS[answer.id] || `Mana ${answer.role}?`,
      kind: 'choice', options: shuffle([answer, ...others], rng).map(m => ({ art: m.art, photo: m.photo, label: m.role, ok: m === answer })),
    };
  },
  bentuk(level, rng) {
    const { answer, options } = choose(SHAPES.slice(0, [3, 5, 8][level]), [3, 4, 5][level], rng, s => ({ shape: s, label: s }));
    return { prompt: `Mana ${answer}?`, kind: 'choice', options };
  },
  ukuran(level, rng) {
    const thing = pick([...THINGS.slice(0, 5), ...ANIMALS.slice(0, 4)], rng);
    const sizes = [[45, 100], [40, 68, 100], [34, 54, 76, 100]][level];
    const items = sizes.map(size => ({ art: thing.art, size, label: `${thing.name} ukuran ${sizes.indexOf(size) + 1}` }));
    if (level === 2) return { prompt: `Urutkan ${thing.name} dari yang paling kecil!`, kind: 'order', options: scramble(items, rng) };
    const big = rng() < 0.5;
    return {
      prompt: `Mana ${thing.name} yang ${level ? 'paling ' : ''}${big ? 'besar' : 'kecil'}?`, kind: 'choice',
      options: shuffle(items.map(o => ({ ...o, ok: o.size === (big ? 100 : sizes[0]) })), rng),
    };
  },
  pola(level, rng) {
    const things = shuffle([...THINGS.slice(0, 5), ...ANIMALS.slice(0, 5)], rng).slice(0, 3);
    if (level === 0) {
      return { prompt: 'Mana gambar yang sama?', kind: 'choice', stimulus: [picture(things[0])], options: shuffle(things, rng).map(t => ({ ...picture(t), ok: t === things[0] })) };
    }
    const unit = level === 1 ? 2 : 3;
    const shown = range(0, level === 1 ? 4 : 6).map(i => things[i % unit]);
    const next = things[shown.length % unit];
    return { prompt: 'Setelah ini gambar apa?', kind: 'choice', stimulus: [...shown.map(picture), { blank: true }], options: shuffle(things, rng).map(t => ({ ...picture(t), ok: t === next })) };
  },
  gerak(level, rng) {
    const [prompt, art] = pick(ACTS[level], rng);
    return { prompt, art, kind: 'act', options: [] };
  },
};

export const makeChallenge = (skill, level, { rng = Math.random, family = DEFAULT_FAMILY } = {}) => ({ skill, ...MAKERS[skill](level, rng, family) });

// Pilih keahlian yang aktif, sebisa mungkin berbeda dari tantangan sebelumnya.
export function nextSkill(skills, lastId, rng = Math.random) {
  const on = SKILLS.map(s => s.id).filter(id => skills[id].on);
  const fresh = on.filter(id => id !== lastId);
  return pick(fresh.length ? fresh : on, rng);
}
