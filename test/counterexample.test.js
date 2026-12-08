import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { argumentProblem, checkCounterexample } from '../src/logic/counterexample.js';

const f = (text) => parse(text, 'estricto');
const invalid = [[f('P → Q'), f('Q')], f('P')];
const valid = [[f('P → Q'), f('¬Q')], f('¬P')];

describe('corrección de un contraejemplo', () => {
	test('un contraejemplo vale', () => {
		assert.deepEqual(checkCounterexample(...invalid, { interpretation: { P: false, Q: true } }), { result: 'correct' });
	});
	test('premisa falsa', () => {
		assert.deepEqual(checkCounterexample(...invalid, { interpretation: { P: false, Q: false } }), { result: 'premise-false', premise: 1 });
	});
	test('conclusión verdadera', () => {
		assert.deepEqual(checkCounterexample(...invalid, { interpretation: { P: true, Q: true } }), { result: 'conclusion-true' });
	});
	test('faltan átomos', () => {
		assert.deepEqual(checkCounterexample(...invalid, { interpretation: { P: false } }), { result: 'missing', missing: ['Q'] });
	});
	test('decir válido cuando no lo es', () => {
		assert.deepEqual(checkCounterexample(...invalid, { valid: true }), { result: 'not-valid' });
	});
	test('razonamiento válido', () => {
		assert.deepEqual(checkCounterexample(...valid, { valid: true }), { result: 'correct' });
		assert.deepEqual(checkCounterexample(...valid, { interpretation: { P: true, Q: true } }), { result: 'valid' });
	});
});

describe('problemas de un razonamiento', () => {
	test('sin problemas', () => assert.equal(argumentProblem(['P → Q', 'Q'], 'P'), null));
	test('ambiguo', () => assert.match(argumentProblem(['P ∧ Q ∨ R'], 'P'), /convenios/));
});
