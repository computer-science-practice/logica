import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkSentence, solutionProblem } from '../src/logic/formalization.js';

const f = (text, convention) => parse(text, convention);
const dictionary = ['P', 'Q', 'R'];

describe('corrección de una frase', () => {
	test('la misma fórmula es correcta', () => {
		assert.deepEqual(checkSentence(f('P → Q'), f('P → Q'), dictionary), { result: 'correct' });
	});

	test('una fórmula equivalente también es correcta', () => {
		assert.equal(checkSentence(f('¬P ∨ ¬Q'), f('¬(P ∧ Q)'), dictionary).result, 'correct');
		assert.equal(checkSentence(f('¬Q → ¬P'), f('P → Q'), dictionary).result, 'correct');
	});

	test('da igual el convenio con el que la escriba el alumno', () => {
		// Con el convenio habitual, P ∧ Q ∨ R es (P ∧ Q) ∨ R.
		assert.equal(checkSentence(f('P ∧ Q ∨ R', 'habitual'), f('(P ∧ Q) ∨ R'), dictionary).result, 'correct');
		// Con el de izquierda a derecha, P ∨ Q ∧ R es (P ∨ Q) ∧ R.
		assert.equal(checkSentence(f('P ∨ Q ∧ R', 'izquierda'), f('(P ∨ Q) ∧ R'), dictionary).result, 'correct');
	});

	test('la implicación al revés no es correcta y dice dónde falla', () => {
		const check = checkSentence(f('Q → P'), f('P → Q'), dictionary);
		assert.equal(check.result, 'different');
		// Primera interpretación en la que difieren: P verdadera y Q falsa.
		assert.deepEqual(check.interpretation, { P: true, Q: false });
		assert.equal(check.answer, true);
		assert.equal(check.solution, false);
	});

	test('un átomo fuera del diccionario se avisa antes de comparar', () => {
		assert.deepEqual(checkSentence(f('P → S'), f('P → Q'), dictionary), { result: 'unknown-atoms', unknown: ['S'] });
		assert.deepEqual(checkSentence(f('p → q'), f('P → Q'), dictionary), { result: 'unknown-atoms', unknown: ['p', 'q'] });
	});

	test('un átomo de más que no cambia nada sigue siendo correcto', () => {
		assert.equal(checkSentence(f('(P → Q) ∧ (R ∨ ¬R)'), f('P → Q'), dictionary).result, 'correct');
	});
});

describe('comprobación de las soluciones al compilar', () => {
	test('una solución bien escrita no tiene problemas', () => {
		assert.equal(solutionProblem('(P ∧ ¬Q) → R', dictionary), null);
	});

	test('una solución ambigua entre convenios se detiene', () => {
		assert.match(solutionProblem('P ∧ Q ∨ R', dictionary), /no se lee igual/);
		assert.match(solutionProblem('P → Q → R', dictionary), /no se lee igual/);
	});

	test('una solución con errores se detiene', () => {
		assert.match(solutionProblem('P ∧', dictionary), /error/);
	});

	test('una solución con átomos fuera del diccionario se detiene', () => {
		assert.match(solutionProblem('P → S', dictionary), /S/);
	});
});
