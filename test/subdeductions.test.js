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
		{ bars: [], hypothesis: null, ids: [] },
		{ bars: [], hypothesis: null, ids: [] },
		{ bars: [], hypothesis: null, ids: [] },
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

test('anidadas a varios niveles: cada una distinta de todas las que la contienen', () => {
	const rows = colors(`
(1) │ P         H
(2) │ │ Q       H
(3) │ │ │ R     H
(4) │ │ │ P     It 1
(5) │ │ R → P   I→ 3-4`);
	const [a, b, c] = rows[3].bars;
	assert.equal(new Set([a, b, c]).size, 3);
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
	assert.deepEqual(subdeductionColors([{ depth: 0, opens: true }]), [{ bars: [], hypothesis: null, ids: [] }]);
});

test('el tercer nivel no repite el color del primero, aunque su hermana anterior lo evite', () => {
	// Como la captura de ALURA: dentro de la segunda subdeducción de un nivel 3, la siguiente.
	const depths = [0, 1, 1, 2, 2, 3, 4, 3, 3, 3, 3, 3, 2, 2, 2, 1, 0];
	const opens = [2, 4, 6, 7, 10, 14];
	const rows = subdeductionColors(depths.map((depth, i) => ({ depth, opens: opens.includes(i + 1) })));
	for (const row of rows) assert.equal(new Set(row.bars).size, row.bars.length, JSON.stringify(row));
});

test('cada subdeducción tiene su identificador: la barra sigue o se corta', () => {
	const rows = colors(`
(1) P ∨ Q     P
(2) │ P       H
(3) │ │ R     H
(4) │ │ R     It 3
(5) │ P       It 2
(6) │ Q       H
(7) │ Q       It 6
(8) Q ∨ P     E∨ 1, 2-5, 6-7`);
	assert.deepEqual(rows[1].ids, rows[4].ids);
	assert.equal(rows[2].ids[0], rows[1].ids[0]);
	assert.notEqual(rows[2].ids[1], undefined);
	assert.notEqual(rows[5].ids[0], rows[4].ids[0]);
	assert.deepEqual(rows[7].ids, []);
});
