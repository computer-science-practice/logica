import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkPredicateSentence, solutionProblem } from '../src/logic/formalization.js';

const p = (text) => parse(text, 'estricto', { predicates: true });
const dictionary = ['E(x)', 'T(x)', 'A(x, y)', 'a'];

describe('formalización con predicados', () => {
	test('corrige por equivalencia en interpretaciones pequeñas', () => {
		const solution = p('∀x (E(x) → ¬T(x))');
		assert.equal(checkPredicateSentence(p('¬∃x (E(x) ∧ T(x))'), solution, dictionary).result, 'correct');
		assert.equal(checkPredicateSentence(p('∀x (E(x) ∧ ¬T(x))'), solution, dictionary).result, 'different-model');
	});

	test('pide fórmulas cerradas y símbolos del diccionario', () => {
		const solution = p('∀x A(a, x)');
		assert.deepEqual(checkPredicateSentence(p('A(a, x)'), solution, dictionary), { result: 'free', variables: ['x'] });
		assert.equal(checkPredicateSentence(p('∀x B(a, x)'), solution, dictionary).result, 'unknown-atoms');
		assert.equal(checkPredicateSentence(p('∀x A(x)'), solution, dictionary).result, 'unknown-atoms');
		assert.equal(checkPredicateSentence(p('∀x A(b, x)'), solution, dictionary).result, 'unknown-atoms');
	});

	test('comprueba las soluciones al compilar', () => {
		assert.equal(solutionProblem('∀x (E(x) → T(x))', dictionary, { predicates: true }), null);
		assert.match(solutionProblem('E(x)', dictionary, { predicates: true }), /libres/);
	});
});
