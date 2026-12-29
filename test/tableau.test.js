// Árboles semánticos: reglas, corrección paso a paso y resolutor, comparado con las tablas de verdad.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/logic/formula.js';
import { atoms, counterexample, evaluate, interpretations } from '../src/logic/semantics.js';
import { counterexampleIn } from '../src/logic/models.js';
import { branch, checkTree, initialOf, openLeaves, ruleOf, simplify, solve } from '../src/logic/tableau.js';

const p = (text) => parse(text, 'estricto');
const q = (text) => parse(text, 'estricto', { predicates: true });
const regla = (de, ...ramas) => ({ tipo: 'regla', de, ramas: ramas.map((r) => r.map(q)) });
const cierre = (hoja, a, b) => ({ tipo: 'cierre', hoja, con: [a, b] });

/** Todas las fórmulas con dos átomos y hasta `depth` conectivas anidadas. */
function formulas(depth) {
	let level = [p('P'), p('Q')];
	for (let i = 0; i < depth; i++) {
		const next = [...level];
		for (const a of level) next.push({ type: 'not', arg: a });
		for (const a of level) for (const b of level) for (const type of ['and', 'or', 'imp', 'iff']) next.push({ type, left: a, right: b });
		level = next;
	}
	return level;
}

describe('reglas', () => {
	test('cada regla conserva el significado: la fórmula es verdadera si y solo si lo es alguna rama', () => {
		for (const f of formulas(2)) {
			const rule = ruleOf(f);
			if (!rule) continue;
			for (const row of interpretations(['P', 'Q'])) {
				assert.equal(evaluate(f, row), rule.ramas.some((part) => part.every((g) => evaluate(g, row))));
			}
		}
	});
	test('los literales no tienen regla', () => {
		assert.equal(ruleOf(p('P')), null);
		assert.equal(ruleOf(p('¬P')), null);
		assert.equal(ruleOf(q('¬R(a, b)')), null);
	});
});

describe('resolutor', () => {
	test('coincide con la tabla de verdad en cientos de razonamientos', () => {
		const some = formulas(2).filter((_, index) => index % 23 === 0);
		let count = 0;
		for (const a of some) {
			for (const b of some) {
				const tree = solve(initialOf([a], b));
				assert.ok(tree);
				const check = checkTree(initialOf([a], b), tree.steps);
				assert.ok(check.ok, JSON.stringify(check));
				assert.equal(check.abiertas.length === 0, counterexample([a], b) === null);
				count++;
			}
		}
		assert.ok(count > 300);
	});
	test('una fórmula y su negación, con dobles negaciones, coinciden con la tabla de verdad', () => {
		const not = (arg) => ({ type: 'not', arg });
		for (const f of formulas(2)) {
			for (const g of [not(f), not(not(f)), { type: 'iff', left: not(f), right: f }, { type: 'and', left: not(not(f)), right: p('P') }]) {
				const check = checkTree([g], solve([g]).steps);
				assert.ok(check.ok);
				assert.equal(check.abiertas.length > 0, interpretations(['P', 'Q']).some((row) => evaluate(g, row)));
			}
		}
	});
	test('una rama abierta y completa da una interpretación que cumple todas las fórmulas', () => {
		for (const f of formulas(2)) {
			const tree = solve([f]);
			const check = checkTree([f], tree.steps);
			if (check.completa === null) continue;
			const row = Object.fromEntries(atoms(f).map((name) => [name, false]));
			for (const node of branch(tree, check.completa)) {
				const formula = simplify(node.formula);
				if (formula.type === 'atom') row[formula.name] = true;
			}
			assert.ok(evaluate(f, row));
		}
	});
	test('con predicados coincide con la búsqueda de contraejemplos', () => {
		for (const [premises, conclusion, valid] of [
			[['∀x (P(x) → Q(x))', 'P(a)'], 'Q(a)', true],
			[['∀x (P(x) → Q(x))', '∃x P(x)'], '∃x Q(x)', true],
			[['∃x P(x)', '∃x Q(x)'], '∃x (P(x) ∧ Q(x))', false],
			[['∀x P(x)'], '∃x P(x)', true],
			[['∃x ∀y R(x, y)'], '∀y ∃x R(x, y)', true],
			[['¬∀x P(x)'], '∃x ¬P(x)', true],
			[['∃x (P(x) ∧ Q(x))'], '∃x P(x) ∧ ∃x Q(x)', true],
			[['∀x (P(x) ∨ Q(x))'], '∀x P(x) ∨ ∀x Q(x)', false],
		]) {
			const initial = initialOf(premises.map(q), q(conclusion));
			const tree = solve(initial);
			assert.ok(tree, conclusion);
			assert.equal(openLeaves(tree).length === 0, valid, conclusion);
			assert.ok(checkTree(initial, tree.steps).ok);
			assert.equal(counterexampleIn(premises.map(q), q(conclusion)) === null, valid);
		}
	});
	test('la solución aplica todas las reglas, aunque al corregir baste con que ya se cumplan', () => {
		const initial = initialOf([p('P → Q'), p('Q')], p('P'));
		assert.equal(solve(initial).steps.length, 1);
		assert.ok(checkTree(initial, []).ok);
	});
	test('un árbol que no termina se detiene', () => assert.equal(solve([q('∀x ∃y R(x, y)')]), null));
});

describe('corrección', () => {
	const mp = [p('P → Q'), p('P'), p('¬Q')];
	const code = (initial, steps) => {
		const check = checkTree(initial, steps);
		return check.ok ? 'ok' : check.code;
	};
	test('un árbol correcto, con las ramas en cualquier orden', () => {
		assert.equal(code(mp, [regla(1, ['¬P'], ['Q']), cierre(4, 2, 4), cierre(5, 3, 5)]), 'ok');
		assert.equal(code(mp, [regla(1, ['Q'], ['¬P']), cierre(4, 4, 3), cierre(5, 2, 5)]), 'ok');
	});
	test('las dobles negaciones no cuentan', () => {
		assert.equal(code([p('¬P → Q')], [regla(1, ['P'], ['Q'])]), 'ok');
		assert.equal(code([p('¬P → Q')], [regla(1, ['¬¬P'], ['Q'])]), 'ok');
		assert.equal(code([p('¬¬P')], [regla(1, ['P'])]), 'ok');
		assert.equal(code([p('¬¬P')], [regla(1, ['¬¬P'])]), 'literal');
		assert.equal(code([p('¬¬(P ∧ Q)')], [regla(1, ['P', 'Q'])]), 'ok');
		assert.equal(code([p('¬¬(P ∧ Q)')], [regla(1, ['P ∧ Q']), regla(2, ['P', 'Q'])]), 'ok');
		assert.equal(code([p('¬¬(P ∧ Q)')], []), 'unfinished');
		assert.equal(code([p('¬¬(P ∧ Q)')], [regla(1, ['P ∧ Q'])]), 'unfinished');
	});
	test('cada fallo tiene su código', () => {
		assert.equal(code(mp, [regla(1, ['¬P', 'Q'])]), 'split');
		assert.equal(code([p('P ∧ Q')], [regla(1, ['P'], ['Q'])]), 'no-split');
		assert.equal(code([p('P ∧ Q')], [regla(1, ['P'])]), 'result');
		assert.equal(code(mp, [regla(1, ['P'], ['Q'])]), 'result-split');
		assert.equal(code(mp, [regla(2, ['P'])]), 'literal');
		assert.equal(code(mp, [regla(1, ['¬P'], ['Q']), cierre(4, 3, 4)]), 'not-contradictory');
		assert.equal(code(mp, [regla(1, ['¬P'], ['Q'])]), 'unclosed');
		assert.equal(code([p('P ∨ Q')], []), 'unfinished');
		assert.equal(code([p('P ∧ Q')], [regla(1, ['P', 'Q']), regla(1, ['P', 'Q'])]), 'repeated');
	});
	test('la regla se aplica en todas las ramas abiertas que pasan por la fórmula', () => {
		const initial = [p('P ∨ Q'), p('R ∨ S')];
		const tree = checkTree(initial, [regla(1, ['P'], ['Q']), regla(2, ['R'], ['S'])]);
		assert.ok(tree.ok);
		assert.equal(tree.abiertas.length, 4);
	});
	test('cuantificadores', () => {
		const e = [q('∃x P(x)'), q('∀x ¬P(x)')];
		assert.equal(code(e, [regla(1, ['P(a)']), regla(2, ['¬P(a)']), cierre(4, 3, 4)]), 'ok');
		assert.equal(code(e, [regla(2, ['¬P(a)']), regla(1, ['P(a)'])]), 'not-new');
		assert.equal(code(e, [regla(2, ['¬P(a)']), regla(1, ['P(b)'])]), 'unfinished-universal');
		assert.equal(code(e, [regla(1, ['P(x)'])]), 'instance');
		assert.equal(code(e, [regla(1, ['Q(a)'])]), 'instance');
		assert.equal(code([q('∀x P(x)')], [regla(1, ['P(a)']), regla(1, ['P(b)'])]), 'ok');
		assert.equal(code([q('∀x P(x)')], [regla(1, ['P(a)']), regla(1, ['P(a)'])]), 'repeated');
		assert.equal(code([q('¬∀x P(x)')], [regla(1, ['¬P(c)'])]), 'ok');
		assert.equal(code([q('∃x R(a, x)')], [regla(1, ['R(a, a)'])]), 'not-new');
	});
});
