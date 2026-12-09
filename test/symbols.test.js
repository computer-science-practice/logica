import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { argumentSymbols, nextSymbol } from '../src/logic/symbols.js';
import { deleteCharBefore } from '../src/scripts/formula-feedback.js';

const read = (texts, predicates = false) => texts.map((text) => parse(text, 'estricto', { predicates }));

test('símbolos de un razonamiento de enunciados: sus átomos', () => {
	assert.deepEqual(argumentSymbols(read(['P → Q', '¬Q'])), { atoms: ['P', 'Q'], predicates: [], variables: [], constants: [] });
});

test('símbolos de un razonamiento con predicados', () => {
	const symbols = argumentSymbols(read(['∀x (I(x) → P(x))', 'I(a)', '∃y R(y, b)'], true));
	assert.deepEqual(symbols, { atoms: [], predicates: ['I', 'P', 'R'], variables: ['x', 'y'], constants: ['a', 'b'] });
});

test('la siguiente letra libre de cada clase', () => {
	assert.equal(nextSymbol('atom', ['P', 'Q']), 'R');
	assert.equal(nextSymbol('variable', ['x', 'y']), 'u');
	assert.equal(nextSymbol('variable', ['u', 'x']), 'v');
	assert.equal(nextSymbol('constant', ['a']), 'b');
	assert.equal(nextSymbol('constant', [..."abcdefghijklmnopqrst"]), 'a1');
	assert.equal(nextSymbol('variable', [...'uvwxyz', 'u1']), 'u2');
});

test('Borrar quita un solo carácter, con los espacios que lo rodean', () => {
	assert.deepEqual(deleteCharBefore('P ∧ Q', 5, 5), { text: 'P ∧', cursor: 3 });
	assert.deepEqual(deleteCharBefore('P ∧', 3, 3), { text: 'P', cursor: 1 });
	assert.deepEqual(deleteCharBefore('P(x)', 4, 4), { text: 'P(x', cursor: 3 });
	assert.deepEqual(deleteCharBefore('P1', 2, 2), { text: 'P', cursor: 1 });
	assert.deepEqual(deleteCharBefore('P → Q', 1, 1), { text: ' → Q', cursor: 0 });
	assert.deepEqual(deleteCharBefore('P ∧ Q', 2, 3), { text: 'P  Q', cursor: 2 });
	assert.deepEqual(deleteCharBefore('', 0, 0), { text: '', cursor: 0 });
});
