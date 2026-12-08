import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkDeduction, parseProof, parseRefs } from '../src/logic/deduction.js';

/** Deducciones de un tema del temario: los bloques de texto cuyas líneas empiezan por (n). */
function proofsOf(file) {
	const text = readFileSync(new URL(`../src/content/docs/${file}`, import.meta.url), 'utf8');
	return [...text.matchAll(/```text\n([\s\S]*?)```/g)]
		.map((block) => block[1])
		.filter((block) => /^\(1\)/.test(block.trim()))
		// Los que solo ilustran una subdeducción acaban dentro de ella.
		.filter((block) => parseProof(block).at(-1).depth === 0);
}

/** Corrige una deducción del temario: premisas = líneas P, conclusión = última línea. */
function check(block, predicates, wrong) {
	const lines = parseProof(block);
	const read = (text) => parse(text, 'estricto', { predicates });
	const premises = lines.filter((line) => line.rule === 'P').map((line) => read(line.formula));
	// En los ejemplos incorrectos, la conclusión no importa: el error llega antes.
	const conclusion = read(wrong ? 'Z' : lines.at(-1).formula);
	return checkDeduction(premises, conclusion, lines, { predicates });
}

for (const [file, predicates] of [
	['temario/tema-3.mdx', false],
	['en/temario/tema-3.mdx', false],
	['temario/tema-8.mdx', true],
	['en/temario/tema-8.mdx', true],
]) {
	describe(`deducciones de ${file}`, () => {
		for (const block of proofsOf(file)) {
			const wrong = block.split('\n').findIndex((row) => row.includes('✗'));
			test(block.split('\n')[0] + ' … ' + block.trim().split('\n').at(-1), () => {
				const result = check(block, predicates, wrong !== -1);
				if (wrong === -1) assert.deepEqual(result, { ok: true });
				else assert.equal(result.ok ? -1 : result.line, wrong, JSON.stringify(result));
			});
		}
	});
}

describe('errores', () => {
	const premises = ['P → Q', 'P'].map((text) => parse(text));
	const run = (rows, conclusion = 'Q', options) =>
		checkDeduction(premises, parse(conclusion), rows.map(([depth, formula, rule, refs = '']) => ({ depth, formula, rule, refs })), options);

	test('una demostración correcta', () => {
		assert.deepEqual(run([[0, 'P → Q', 'P'], [0, 'P', 'P'], [0, 'Q', 'E→', '1, 2']]), { ok: true });
	});

	test('E→ al revés no vale', () => {
		const result = run([[0, 'P → Q', 'P'], [0, 'Q', 'H'], [0, 'P', 'E→', '1, 2']], 'P');
		assert.equal(result.code, 'hypothesis-outside');
		const wrong = checkDeduction([parse('P → Q'), parse('Q')], parse('P'), [
			{ depth: 0, formula: 'P → Q', rule: 'P' },
			{ depth: 0, formula: 'Q', rule: 'P' },
			{ depth: 0, formula: 'P', rule: 'E→', refs: '1, 2' },
		]);
		assert.equal(wrong.code, 'wrong');
		assert.equal(wrong.line, 2);
	});

	test('no se puede usar una línea de una subdeducción cerrada', () => {
		const result = run([
			[0, 'P → Q', 'P'],
			[1, 'P', 'H'],
			[1, 'Q', 'E→', '1, 2'],
			[0, 'P → Q', 'I→', '2-3'],
			[0, 'Q', 'It', '3'],
		]);
		assert.equal(result.code, 'ref-closed');
		assert.equal(result.line, 4);
	});

	test('no se puede terminar con una subdeducción abierta', () => {
		const result = run([[0, 'P → Q', 'P'], [1, 'P', 'H'], [1, 'Q', 'E→', '1, 2']]);
		assert.equal(result.code, 'open-subdeduction');
	});

	test('subir de nivel solo con una hipótesis', () => {
		assert.equal(run([[0, 'P → Q', 'P'], [1, 'P', 'P']]).code, 'open-without-hypothesis');
	});

	test('regla no permitida en el ejercicio', () => {
		const result = run([[0, 'P → Q', 'P'], [0, 'P', 'P'], [0, '¬¬Q', 'DN', '1']], 'Q', { rules: ['P', 'H', 'E→'] });
		assert.equal(result.code, 'rule-not-allowed');
	});

	test('una equivalencia se aplica a una parte de la fórmula', () => {
		const result = checkDeduction([parse('R ∧ ¬(P ∨ Q)')], parse('R ∧ (¬P ∧ ¬Q)'), [
			{ depth: 0, formula: 'R ∧ ¬(P ∨ Q)', rule: 'P' },
			{ depth: 0, formula: 'R ∧ (¬P ∧ ¬Q)', rule: 'DM', refs: '1' },
		]);
		assert.deepEqual(result, { ok: true });
	});

	test('la última línea tiene que ser la conclusión', () => {
		assert.equal(run([[0, 'P → Q', 'P'], [0, 'P', 'P']]).code, 'not-conclusion');
	});

	test('lee las líneas citadas', () => {
		assert.deepEqual(parseRefs('1, 4-5, 6-7'), [
			{ kind: 'line', n: 1 },
			{ kind: 'range', from: 4, to: 5 },
			{ kind: 'range', from: 6, to: 7 },
		]);
		assert.equal(parseRefs('1, a'), null);
	});
});
