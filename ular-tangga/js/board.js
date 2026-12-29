// Papan ular tangga. Koordinat [kolom, baris] dihitung dari kiri bawah.
const LAYOUTS = {
  5: {
    ladders: [[[2, 0], [1, 2]], [[4, 1], [3, 3]], [[0, 2], [0, 4]]],
    snakes: [[[3, 4], [4, 2]], [[1, 3], [0, 1]], [[3, 2], [4, 0]]],
  },
  6: {
    ladders: [[[1, 0], [1, 1]], [[3, 0], [2, 2]], [[0, 1], [0, 3]], [[4, 3], [4, 5]]],
    snakes: [[[1, 5], [1, 3]], [[3, 5], [2, 3]], [[5, 4], [5, 2]], [[3, 2], [4, 0]]],
  },
  8: {
    ladders: [[[2, 0], [1, 2]], [[6, 1], [7, 3]], [[0, 3], [1, 5]], [[4, 3], [4, 5]], [[6, 5], [5, 7]]],
    snakes: [[[1, 7], [2, 5]], [[3, 6], [2, 3]], [[7, 6], [7, 4]], [[5, 4], [5, 2]], [[4, 2], [5, 0]], [[3, 7], [4, 6]]],
  },
};

export const SIZES = [5, 6, 8];

export const cellAt = (size, [col, row]) => row * size + 1 + (row % 2 ? size - 1 - col : col);

export function coordOf(size, cell) {
  const row = Math.floor((cell - 1) / size);
  const i = (cell - 1) % size;
  return [row % 2 ? size - 1 - i : i, row];
}

export function makeBoard(size) {
  const pairs = list => list.map(([from, to]) => ({ from: cellAt(size, from), to: cellAt(size, to) }));
  return { size, last: size * size, ladders: pairs(LAYOUTS[size].ladders), snakes: pairs(LAYOUTS[size].snakes) };
}

export function jumpAt(board, cell) {
  const ladder = board.ladders.find(j => j.from === cell);
  if (ladder) return { type: 'ladder', ...ladder };
  const snake = board.snakes.find(j => j.from === cell);
  return snake ? { type: 'snake', ...snake } : null;
}

// Tangga: berhasil = tetap di atas, gagal = kembali turun.
// Ular: berhasil = kembali naik, gagal = tetap di bawah.
export const cellAfterChallenge = (jump, success) =>
  jump.type === 'ladder' ? (success ? jump.to : jump.from) : (success ? jump.from : jump.to);

// Tidak perlu angka dadu yang pas untuk menang.
export const cellAfterRoll = (board, cell, dice) => Math.min(board.last, cell + dice);
