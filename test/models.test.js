import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { counterexampleIn, describeModel, differenceIn, evaluateIn, signatureOf } from '../src/logic/models.js';

const p = (text) => parse(text, 'estricto', { predicates: true });

describe('interpretaciones de predicados', () => {
	test('evalúa con cuantificadores', () => {
		const model = { size: 2, preds: { A: new Set(['1,1', '2,2']) }, consts: {}, atoms: {} };
		assert.equal(evaluateIn(p('∀x ∃y A(x, y)'), model), true);
		assert.equal(evaluateIn(p('∃y ∀x A(x, y)'), model), false);
	});

	test('distingue fórmulas no equivalentes y acepta las equivalentes', () => {
		assert.equal(differenceIn(p('∀x (E(x) → ¬S(x))'), p('¬∃x (E(x) ∧ S(x))')), null);
		assert.equal(differenceIn(p('¬∀x (E(x) → A(x))'), p('∃x (E(x) ∧ ¬A(x))')), null);
		assert.notEqual(differenceIn(p('∀x (E(x) → T(x))'), p('∀x (E(x) ∧ T(x))')), null);
		assert.notEqual(differenceIn(p('∀x ∃y A(x, y)'), p('∃y ∀x A(x, y)')), null);
		assert.notEqual(differenceIn(p('∀x (P(x) → E(x))'), p('∀x (E(x) → P(x))')), null);
	});

	test('encuentra los contraejemplos del temario', () => {
		const ce = counterexampleIn([p('∃x (E(x) ∧ T(x))'), p('∃x (E(x) ∧ N(x))')], p('∃x (E(x) ∧ T(x) ∧ N(x))'));
		assert.equal(ce?.size, 2);
		assert.equal(counterexampleIn([p('∀x (I(x) → P(x))'), p('I(a)')], p('P(a)')), null);
		const m = counterexampleIn([p('∀x (E(x) → A(x))'), p('∃x A(x)')], p('∃x E(x)'));
		assert.equal(describeModel(m, signatureOf(p('∀x (E(x) → A(x))'), p('∃x E(x)')), { truth: 'V', falsity: 'F' }), 'D = {1}; A(1) = V, E(1) = F');
	});
});
