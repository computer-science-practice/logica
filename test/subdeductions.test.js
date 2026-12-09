import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseProof } from '../src/logic/deduction.js';
import { COLORS, subdeductionColors } from '../src/logic/subdeductions.js';

/** Colores de una demostración escrita como en el temario. */
const colors = (text) =>
	subdeductionColors(parseProof(text).map((line) => ({ depth: line.depth, opens: line.rule === 'H' })));

test('sin subdeducciones no hay colores', () => {
	const rows = colors(`
(1) P → Q   P
(2) P       P
(3) Q       E→ 1, 2`);
	assert.deepEqual(rows, [
		{ bars: [], hypothesis: null },
		{ bars: [], hypothesis: null },
		{ bars: [], hypothesis: null },
	]);
});

test('una subdeducción: su hipótesis y sus barras llevan el mismo color', () => {
	const rows = colors(`
(1) P → Q   P
(2) │ P     H
(3) │ Q     E→ 1, 2
(4) P → Q   I→ 2-3`);
	assert.equal(rows[1].hypothesis, rows[2].bars[0]);
	assert.deepEqual(rows[1].bars, rows[2].bars);
	assert.deepEqual(rows[3].bars, []);
});

test('dos subdeducciones seguidas en el mismo nivel tienen colores distintos', () => {
	const rows = colors(`
(1) (P ∧ Q) ∨ P   P
(2) │ P ∧ Q       H
(3) │ P           E∧ 2
(4) │ P           H
(5) │ P           It 4
(6) P             E∨ 1, 2-3, 4-5`);
	assert.notEqual(rows[1].hypothesis, rows[3].hypothesis);
	assert.equal(rows[2].bars[0], rows[1].hypothesis);
	assert.equal(rows[4].bars[0], rows[3].hypothesis);
});

test('una subdeducción dentro de otra tiene otro color', () => {
	const rows = colors(`
(1) │ P           H
(2) │ │ Q         H
(3) │ │ P         It 1
(4) │ Q → P       I→ 2-3
(5) P → (Q → P)   I→ 1-4`);
	const [outer, inner] = rows[2].bars;
	assert.notEqual(outer, inner);
	assert.equal(rows[0].hypothesis, outer);
	assert.equal(rows[1].hypothesis, inner);
	assert.deepEqual(rows[3].bars, [outer]);
});

test('los colores se turnan y siempre están entre 0 y COLORS - 1', () => {
	const text = Array.from({ length: 10 }, (_, i) => `(${i + 1}) │ P   H`).join('\n');
	const rows = colors(text);
	const used = rows.map((row) => row.hypothesis);
	for (let i = 1; i < used.length; i++) assert.notEqual(used[i], used[i - 1]);
	assert.ok(used.every((color) => color >= 0 && color < COLORS));
	assert.equal(new Set(used).size, COLORS);
});

test('anidadas a varios niveles: cada una distinta de la que la contiene', () => {
	const rows = colors(`
(1) │ P         H
(2) │ │ Q       H
(3) │ │ │ R     H
(4) │ │ │ P     It 1
(5) │ │ R → P   I→ 3-4`);
	const [a, b, c] = rows[3].bars;
	assert.notEqual(a, b);
	assert.notEqual(b, c);
	assert.deepEqual(rows[4].bars, [a, b]);
});

test('una línea mal sangrada (salta un nivel) también lleva barras de color', () => {
	const rows = subdeductionColors([
		{ depth: 0, opens: false },
		{ depth: 2, opens: false },
	]);
	assert.equal(rows[1].bars.length, 2);
	assert.notEqual(rows[1].bars[0], rows[1].bars[1]);
});

test('una H fuera de toda subdeducción no abre ninguna', () => {
	assert.deepEqual(subdeductionColors([{ depth: 0, opens: true }]), [{ bars: [], hypothesis: null }]);
});
