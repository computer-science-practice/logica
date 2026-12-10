import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { ADD_GROUPS, argumentSymbols } from '../src/logic/symbols.js';
import { isVariableName } from '../src/logic/formula.js';
import { deleteCharBefore } from '../src/scripts/formula-feedback.js';

const read = (texts, predicates = false) => texts.map((text) => parse(text, 'estricto', { predicates }));

test('símbolos de un razonamiento de enunciados: sus átomos', () => {
	assert.deepEqual(argumentSymbols(read(['P → Q', '¬Q'])), { atoms: ['P', 'Q'], predicates: [], variables: [], constants: [] });
});

test('símbolos de un razonamiento con predicados', () => {
	const symbols = argumentSymbols(read(['∀x (I(x) → P(x))', 'I(a)', '∃y R(y, b)'], true));
	assert.deepEqual(symbols, { atoms: [], predicates: ['I', 'P', 'R'], variables: ['x', 'y'], constants: ['a', 'b'] });
});

test('"Añadir" ofrece cada letra una vez y en la fila de su clase', () => {
	const predicates = ADD_GROUPS.predicates.flatMap((group) => group.letters.map((letter) => [letter, group.row]));
	assert.equal(new Set(predicates.map(([letter]) => letter)).size, predicates.length);
	for (const [letter, row] of predicates) assert.equal(isVariableName(letter), row === 'variable', letter);
	assert.deepEqual(ADD_GROUPS.predicates.find((group) => group.group === 'free')?.letters, ['u', 'v', 'w']);
	assert.deepEqual(ADD_GROUPS.predicates.find((group) => group.group === 'bound')?.letters, ['x', 'y', 'z']);
	assert.ok(ADD_GROUPS.propositional[0].letters.every((letter) => /^[A-Z]$/.test(letter)));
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
