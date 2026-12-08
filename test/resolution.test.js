import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { checkResolution, parseClause, refutable, resolvents, formatClause } from '../src/logic/resolution.js';

const S = (...texts) => texts.map((text) => parseClause(text));
const row = (troncal, lateral, resolvente) => ({ troncal, lateral, resolvente });

describe('resolución', () => {
	test('lee cláusulas sin importar el orden ni las repeticiones', () => {
		assert.deepEqual(parseClause('Q ∨ ¬P ∨ Q'), parseClause('¬P ∨ Q'));
		assert.deepEqual(parseClause('■'), []);
		assert.deepEqual(parseClause('[]'), []);
		assert.throws(() => parseClause('P ∧ Q'));
		assert.throws(() => parseClause('¬(P ∨ Q)'));
	});

	test('una resolvente por cada pareja de contrarios', () => {
		const r = resolvents(parseClause('P ∨ Q'), parseClause('¬P ∨ ¬Q')).map((x) => formatClause(x.resolvent));
		assert.deepEqual(r.sort(), ['P ∨ ¬P', 'Q ∨ ¬Q'].sort());
	});

	test('acepta la resolución lineal del temario', () => {
		const set = S('¬P ∨ Q ∨ R', 'P', '¬Q', '¬R');
		const rows = [row('¬R', '¬P ∨ Q ∨ R', '¬P ∨ Q'), row('', '¬Q', '¬P'), row('', 'P', '■')];
		assert.deepEqual(checkResolution(set, rows), { ok: true });
		assert.equal(refutable(set), true);
	});

	test('dice el primer fallo', () => {
		const set = S('P ∨ S', '¬S', '¬P ∨ Q', '¬T ∨ Q', '¬Q');
		assert.equal(checkResolution(set, [row('Q', '¬Q', '■')]).code, 'start');
		assert.equal(checkResolution(set, [row('¬Q', 'P', '■')]).code, 'lateral');
		assert.equal(checkResolution(set, [row('¬Q', '¬S', '■')]).code, 'no-pair');
		assert.equal(checkResolution(set, [row('¬Q', '¬P ∨ Q', 'P')]).code, 'resolvent');
		assert.equal(checkResolution(set, [row('¬Q', '¬P ∨ Q', '¬P')]).code, 'not-finished');
		assert.equal(checkResolution(set, [row('¬Q', '¬P ∨ Q', '¬P'), row('', 'P ∨ S', 'S'), row('', '¬S', '■'), row('', 'P', 'P')]).code, 'after-empty');
		assert.equal(checkResolution(set, [row('¬Q', 'P ∧ Q', '¬P')]).code, 'not-clause');
		assert.deepEqual(checkResolution(set, [row('¬Q', '¬P ∨ Q', '¬P'), row('', 'P ∨ S', 'S'), row('', '¬S', '■')]), { ok: true });
	});

	test('las troncales anteriores sirven de lateral', () => {
		// P ∨ Q, ¬P ∨ Q, P ∨ ¬Q, ¬P ∨ ¬Q: hace falta reutilizar una troncal.
		const set = S('P ∨ Q', '¬P ∨ Q', 'P ∨ ¬Q', '¬P ∨ ¬Q');
		const rows = [row('P ∨ Q', '¬P ∨ Q', 'Q'), row('', 'P ∨ ¬Q', 'P'), row('', '¬P ∨ ¬Q', '¬Q'), row('', 'Q', '■')];
		assert.deepEqual(checkResolution(set, rows), { ok: true });
	});

	test('sabe si se puede llegar a ■', () => {
		assert.equal(refutable(S('P ∨ Q', '¬P ∨ R', '¬R')), false);
		assert.equal(refutable(S('P ∨ Q', '¬P ∨ R', '¬Q ∨ R', '¬R')), true);
	});
});
