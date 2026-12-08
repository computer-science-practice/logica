import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkPrenex, checkSkolem } from '../src/logic/skolem.js';

const p = (text) => parse(text, 'estricto', { predicates: true });
const prenex = (original, answer) => checkPrenex(p(original), p(answer));
const skolem = (original, answer, solution) => checkSkolem(p(original), p(answer), p(solution));

describe('forma normal prenexa', () => {
	test('acepta formas prenexas equivalentes', () => {
		assert.equal(prenex('∀x P(x) ∨ ∀y Q(y)', '∀x ∀y (P(x) ∨ Q(y))').result, 'correct');
		assert.equal(prenex('∀x P(x) ∨ ∀y Q(y)', '∀y ∀x (Q(y) ∨ P(x))').result, 'correct');
		assert.equal(prenex('∃x P(x) → ∀y Q(y)', '∀x ∀y (¬P(x) ∨ Q(y))').result, 'correct');
	});

	test('rechaza lo que no es equivalente', () => {
		const check = prenex('∀x P(x) ∨ ∀x Q(x)', '∀x (P(x) ∨ Q(x))');
		assert.equal(check.result, 'different-model');
		assert.equal(check.answer, true);
		assert.equal(check.original, false);
	});

	test('pide los cuantificadores delante y sin variables libres', () => {
		assert.deepEqual(prenex('∀x P(x) ∨ ∀y Q(y)', '∀x P(x) ∨ ∀y Q(y)'), { result: 'not-form', reason: 'not-prenex' });
		assert.equal(prenex('∀x P(x)', 'P(x)').result, 'free');
	});
});

describe('forma normal de Skolem', () => {
	const original = '∀x (P(x) → ∃y Q(x, y))';
	const solution = '∀x (¬P(x) ∨ Q(x, f(x)))';

	test('acepta la solución con otros nombres y otra FNC de la matriz', () => {
		assert.equal(skolem(original, solution, solution).result, 'correct');
		assert.equal(skolem(original, '∀z (Q(z, g(z)) ∨ ¬P(z))', solution).result, 'correct');
		assert.equal(skolem('∃x ∀y ¬R(x, y) ∧ ∃x P(x)', '∀y (¬R(a, y) ∧ P(b))', '∀y (¬R(c, y) ∧ P(d))').result, 'correct');
		assert.equal(skolem('∀x ∃y (P(x) ∧ (Q(y) ∨ R(y)))', '∀x (P(x) ∧ (Q(f(x)) ∨ R(f(x))))', '∀x ((Q(f(x)) ∨ R(f(x))) ∧ P(x))').result, 'correct');
	});

	test('distingue constantes de funciones y los símbolos de la fórmula', () => {
		assert.equal(skolem(original, '∀x (¬P(x) ∨ Q(x, a))', solution).result, 'different-skolem');
		// Una constante que ya está en la fórmula no es de Skolem.
		assert.equal(skolem('∃x P(x) ∧ Q(a)', 'P(a) ∧ Q(a)', 'P(b) ∧ Q(a)').result, 'different-skolem');
		assert.equal(skolem('∃x P(x) ∧ Q(a)', 'P(c) ∧ Q(a)', 'P(b) ∧ Q(a)').result, 'correct');
	});

	test('dice qué le falta a la forma', () => {
		assert.deepEqual(skolem(original, '∀x ∃y (¬P(x) ∨ Q(x, y))', solution), { result: 'not-form', reason: 'existential' });
		assert.deepEqual(skolem(original, '∀x (P(x) → Q(x, f(x)))', solution), { result: 'not-form', reason: 'matrix' });
		assert.deepEqual(skolem('∀x P(x) ∧ ∀y Q(y)', '∀x P(x) ∧ ∀y Q(y)', '∀x ∀y (P(x) ∧ Q(y))'), { result: 'not-form', reason: 'not-prenex' });
		assert.equal(skolem(original, '¬P(x) ∨ Q(x, f(x))', solution).result, 'free');
	});
});
