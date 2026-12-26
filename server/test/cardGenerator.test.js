const test = require('node:test');
const assert = require('node:assert/strict');
const { generateCard } = require('../cardGenerator');

test('every card follows the Tombala rules', () => {
  for (let i = 0; i < 2000; i++) {
    const { grid } = generateCard();
    const numbers = grid.flat().filter((n) => n !== null);

    assert.equal(numbers.length, 15);
    assert.equal(new Set(numbers).size, 15);
    for (const row of grid) {
      assert.equal(row.filter((n) => n !== null).length, 5);
    }

    for (let col = 0; col < 9; col++) {
      const column = grid.map((row) => row[col]).filter((n) => n !== null);
      assert.ok(column.length >= 1 && column.length <= 3);
      assert.deepEqual(column, [...column].sort((a, b) => a - b));
      for (const n of column) {
        assert.equal(Math.min(Math.floor(n / 10), 8), col);
      }
    }
  }
});
