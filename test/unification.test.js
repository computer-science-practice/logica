import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parse } from '../src/logic/formula.js';
import { checkUnification, formatSubstitution, parseSubstitution, unify } from '../src/logic/unification.js';
import { checkResolution, parseClause } from '../src/logic/resolution.js';

const p = (text) => parse(text, 'estricto', { predicates: true });
const mgu = (a, b) => {
	const result = unify(p(a), p(b));
	return result && formatSubstitution(result);
};

describe('sustituciones', () => {
	test('se leen con o sin llaves', () => {
		assert.equal(formatSubstitution(parseSubstitution('{x/a, y/f(z, b)}')), '{x/a, y/f(z, b)}');
		assert.equal(formatSubstitution(parseSubstitution('x/a')), '{x/a}');
		assert.equal(parseSubstitution('{}').size, 0);
		assert.equal(parseSubstitution('').size, 0);
	});

	test('cumplen las reglas del temario', () => {
		assert.throws(() => parseSubstitution('a/x'), { code: 'variable' });
		assert.throws(() => parseSubstitution('x/f(x)'), { code: 'occurs' });
		assert.throws(() => parseSubstitution('x/a, x/b'), { code: 'repeated' });
		assert.throws(() => parseSubstitution('x a'), { code: 'syntax' });
	});
});

describe('algoritmo de unificación', () => {
	test('da el unificador más general', () => {
		assert.equal(mgu('Q(x, g(x), a)', 'Q(f(z), u, w)'), '{x/f(z), u/g(f(z)), w/a}');
		assert.equal(mgu('R(x, f(y), y)', 'R(g(z), f(a), z)'), '{x/g(a), y/a, z/a}');
		assert.equal(mgu('P(x, f(x))', 'P(a, y)'), '{x/a, y/f(a)}');
	});

	test('detecta lo que no se puede unificar', () => {
		for (const [a, b] of [['P(a, x)', 'P(b, y)'], ['P(x, x)', 'P(a, b)'], ['P(x)', 'P(f(x))'], ['P(x)', 'Q(x)']]) {
			assert.equal(mgu(a, b), null, `${a} y ${b}`);
		}
	});

	test('corrige respuestas', () => {
		assert.equal(checkUnification('P(x)', 'P(y)', '{y/x}').general, true);
		assert.equal(checkUnification('P(x)', 'P(y)', '{x/a, y/a}').general, false);
		assert.equal(checkUnification('P(x)', 'P(a)', '{x/b}').result, 'not-unifier');
		assert.equal(checkUnification('P(x)', 'P(f(x))', null).result, 'correct-not-unifiable');
		assert.equal(checkUnification('P(x)', 'P(a)', null).result, 'unifiable');
	});
});

describe('resolución con predicados', () => {
	const options = { predicates: true };
	const set = ['¬I(x) ∨ P(x)', 'I(a)', '¬P(a)'].map((text) => parseClause(text, 'estricto', options));

	test('acepta una resolución con sustituciones', () => {
		const rows = [
			{ troncal: '¬P(a)', lateral: '¬I(x) ∨ P(x)', sustitucion: '{x/a}', resolvente: '¬I(a)' },
			{ troncal: '', lateral: 'I(a)', sustitucion: '', resolvente: '■' },
		];
		assert.deepEqual(checkResolution(set, rows, options), { ok: true });
	});

	test('acepta laterales con las variables renombradas', () => {
		const rows = [
			{ troncal: '¬P(a)', lateral: '¬I(z) ∨ P(z)', sustitucion: 'z/a', resolvente: '¬I(a)' },
			{ troncal: '', lateral: 'I(a)', sustitucion: '', resolvente: '■' },
		];
		assert.deepEqual(checkResolution(set, rows, options), { ok: true });
	});

	test('pide la sustitución que unifica', () => {
		const rows = [{ troncal: '¬P(a)', lateral: '¬I(x) ∨ P(x)', sustitucion: '', resolvente: '¬I(a)' }];
		assert.equal(checkResolution(set, rows, options).code, 'no-unifier');
		const bad = [{ troncal: '¬P(a)', lateral: '¬I(x) ∨ P(x)', sustitucion: 'x/f(x)', resolvente: '¬I(a)' }];
		assert.equal(checkResolution(set, bad, options).code, 'substitution-occurs');
	});
});
