const CARD_COLORS = ['pink', 'green', 'yellow', 'blue'];

const COL_RANGES = [
  [1, 9],
  [10, 19],
  [20, 29],
  [30, 39],
  [40, 49],
  [50, 59],
  [60, 69],
  [70, 79],
  [80, 90],
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickUniqueNumbers(min, max, count) {
  const pool = [];
  for (let n = min; n <= max; n++) pool.push(n);
  return shuffle(pool)
    .slice(0, count)
    .sort((a, b) => a - b);
}

/**
 * Creates a 3x9 card that follows the Turkish Tombala rules:
 * - 15 numbers in total, exactly 5 numbers and 4 blanks per row
 * - 1 to 3 numbers per column
 * - Numbers in a column increase from top to bottom
 */
function generateCard(existingSignatures = new Set()) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const colCounts = new Array(9).fill(1);
    let remaining = 6;

    while (remaining > 0) {
      const col = randInt(0, 8);
      if (colCounts[col] < 3) {
        colCounts[col]++;
        remaining--;
      }
    }

    const grid = [
      new Array(9).fill(null),
      new Array(9).fill(null),
      new Array(9).fill(null),
    ];
    const rowRemaining = [5, 5, 5];

    const colsByCount = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const size3 = shuffle(colsByCount.filter((c) => colCounts[c] === 3));
    const size2 = shuffle(colsByCount.filter((c) => colCounts[c] === 2));
    const size1 = shuffle(colsByCount.filter((c) => colCounts[c] === 1));

    const colRows = new Array(9).fill(null).map(() => []);

    for (const c of size3) {
      colRows[c] = [0, 1, 2];
      rowRemaining[0]--;
      rowRemaining[1]--;
      rowRemaining[2]--;
    }

    for (const c of size2) {
      const rows = shuffle([0, 1, 2]).sort((a, b) => rowRemaining[b] - rowRemaining[a]);
      const chosen = [rows[0], rows[1]].sort((a, b) => a - b);
      colRows[c] = chosen;
      rowRemaining[chosen[0]]--;
      rowRemaining[chosen[1]]--;
    }

    for (const c of size1) {
      const rows = shuffle([0, 1, 2]).sort((a, b) => rowRemaining[b] - rowRemaining[a]);
      const chosen = rows[0];
      colRows[c] = [chosen];
      rowRemaining[chosen]--;
    }

    if (rowRemaining[0] !== 0 || rowRemaining[1] !== 0 || rowRemaining[2] !== 0) {
      continue;
    }

    const allNumbers = [];
    for (let c = 0; c < 9; c++) {
      const [min, max] = COL_RANGES[c];
      const nums = pickUniqueNumbers(min, max, colCounts[c]);
      const rows = colRows[c];
      for (let i = 0; i < rows.length; i++) {
        grid[rows[i]][c] = nums[i];
        allNumbers.push(nums[i]);
      }
    }

    const signature = allNumbers.sort((a, b) => a - b).join(',');
    if (!existingSignatures.has(signature)) {
      const color = CARD_COLORS[existingSignatures.size % CARD_COLORS.length];
      return { grid, color, signature };
    }
  }

  throw new Error('Benzersiz tombala kartı üretilemedi.');
}

module.exports = {
  generateCard,
  CARD_COLORS,
};
