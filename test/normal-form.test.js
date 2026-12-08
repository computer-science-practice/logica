import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkNormalForm, formProblem } from '../src/logic/normal-form.js';

const p = (text) => parse(text);

describe('formas normales', () => {
	test('reconoce la FNC y la FND', () => {
		assert.equal(formProblem(p('(P ∨ ¬Q) ∧ (¬P ∨ R ∨ S) ∧ Q'), 'fnc'), null);
		assert.equal(formProblem(p('(P ∧ ¬Q) ∨ (¬P ∧ R ∧ S) ∨ Q'), 'fnd'), null);
		assert.equal(formProblem(p('(P ∧ ¬Q) ∨ R'), 'fnc'), 'nesting');
		assert.equal(formProblem(p('(P ∨ Q) ∧ R'), 'fnd'), 'nesting');
		assert.equal(formProblem(p('¬(P ∨ Q)'), 'fnc'), 'negation');
		assert.equal(formProblem(p('¬¬P'), 'fnc'), 'negation');
		assert.equal(formProblem(p('P → Q'), 'fnd'), 'connective');
	});

	test('un literal y una conjunción de literales están en las dos formas', () => {
		for (const text of ['P', '¬P', 'P ∧ Q', 'P ∨ ¬Q']) {
			assert.equal(formProblem(p(text), 'fnc'), null, text);
			assert.equal(formProblem(p(text), 'fnd'), null, text);
		}
	});

	test('corrige: equivalencia primero, forma después', () => {
		const original = p('(P ∨ Q) → (R ∧ ¬P)');
		assert.deepEqual(checkNormalForm(original, p('¬P ∧ (¬Q ∨ R)'), 'fnc'), { result: 'correct' });
		assert.deepEqual(checkNormalForm(original, p('(¬P ∨ R) ∧ ¬P ∧ (¬Q ∨ R) ∧ (¬Q ∨ ¬P)'), 'fnc'), { result: 'correct' });
		assert.equal(checkNormalForm(original, p('¬P ∧ R'), 'fnc').result, 'different');
		assert.deepEqual(checkNormalForm(original, p('(¬P ∧ ¬Q) ∨ (R ∧ ¬P)'), 'fnc'), { result: 'not-form', reason: 'nesting' });
		assert.deepEqual(checkNormalForm(original, p('(¬P ∧ ¬Q) ∨ (R ∧ ¬P)'), 'fnd'), { result: 'correct' });
	});
});
