// @ts-check
// Formas del tema 9: forma normal prenexa y forma normal de Skolem (FNS).
//
// - Prenexa: la respuesta tiene que ser equivalente a la fórmula de partida (se comprueba en
//   interpretaciones pequeñas, como la formalización con predicados) y tener todos los
//   cuantificadores al principio.
// - FNS: no es equivalente a la fórmula de partida, así que se compara con la solución: la
//   respuesta tiene que tener solo universales al principio, la matriz en FNC y, cambiando el
//   nombre de las variables y de las constantes y funciones de Skolem, una matriz equivalente
//   (como enunciado) a la de la solución. Así vale cualquier FNC de la matriz y cualquier orden de
//   los universales, pero la eskolemización tiene que ser la de los pasos del tema.

import { format } from './formula.js';
import { differenceIn, evaluateIn } from './models.js';
import { difference } from './semantics.js';
import { freeVariables } from './deduction.js';
import { checkNormalForm, formProblem } from './normal-form.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./formula.js').Term} Term */
/** @typedef {import('./models.js').Model} Model */

/**
 * Prefijo de cuantificadores y matriz.
 * @param {Formula} formula
 * @returns {{ prefix: { type: 'forall' | 'exists'; variable: string }[]; matrix: Formula }}
 */
export function splitPrefix(formula) {
	const prefix = [];
	let node = formula;
	while (node.type === 'forall' || node.type === 'exists') {
		prefix.push({ type: node.type, variable: node.variable });
		node = node.body;
	}
	return { prefix, matrix: node };
}

/**
 * Si la fórmula tiene algún cuantificador.
 * @param {Formula} formula
 * @returns {boolean}
 */
export function hasQuantifier(formula) {
	switch (formula.type) {
		case 'forall':
		case 'exists':
			return true;
		case 'not':
			return hasQuantifier(formula.arg);
		case 'atom':
		case 'pred':
			return false;
		default:
			return hasQuantifier(formula.left) || hasQuantifier(formula.right);
	}
}

/** @param {Formula} formula */
const hasExists = (formula) => {
	switch (formula.type) {
		case 'exists':
			return true;
		case 'forall':
			return hasExists(formula.body);
		case 'not':
			return hasExists(formula.arg);
		case 'atom':
		case 'pred':
			return false;
		default:
			return hasExists(formula.left) || hasExists(formula.right);
	}
};

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'free' }
 *   | { result: 'different-model'; model: Model; answer: boolean; original: boolean }
 *   | { result: 'not-form'; reason: 'not-prenex' | 'existential' | 'matrix' }
 *   | { result: 'different-skolem' }} QuantifierFormCheck
 */

/**
 * Corrige una forma prenexa: sin variables libres, equivalente y con los cuantificadores delante.
 * @param {Formula} original
 * @param {Formula} answer
 * @returns {QuantifierFormCheck}
 */
export function checkPrenex(original, answer) {
	if (freeVariables(answer).size > 0) return { result: 'free' };
	const model = differenceIn(answer, original);
	if (model) return { result: 'different-model', model, ...values(answer, original, model) };
	return hasQuantifier(splitPrefix(answer).matrix) ? { result: 'not-form', reason: 'not-prenex' } : { result: 'correct' };
}

/**
 * @param {Formula} answer
 * @param {Formula} original
 * @param {Model} model
 */
const values = (answer, original, model) => ({ answer: evaluateIn(answer, model), original: evaluateIn(original, model) });

/**
 * Corrige una forma normal de Skolem comparándola con la solución.
 * @param {Formula} original La fórmula de partida (para saber qué símbolos son de Skolem).
 * @param {Formula} answer
 * @param {Formula} solution
 * @returns {QuantifierFormCheck}
 */
export function checkSkolem(original, answer, solution) {
	if (freeVariables(answer).size > 0) return { result: 'free' };
	if (hasExists(answer)) return { result: 'not-form', reason: 'existential' };
	const { matrix } = splitPrefix(answer);
	if (hasQuantifier(matrix)) return { result: 'not-form', reason: 'not-prenex' };
	if (formProblem(matrix, 'fnc')) return { result: 'not-form', reason: 'matrix' };
	return sameSkolem(original, matrix, splitPrefix(solution).matrix) ? { result: 'correct' } : { result: 'different-skolem' };
}

/**
 * Símbolos de una fórmula: variables, constantes y funciones (con su número de argumentos).
 * @param {Formula} formula
 */
export function symbolsOf(formula) {
	const vars = new Set();
	const consts = new Set();
	/** @type {Map<string, number>} */
	const fns = new Map();
	/** @param {Term} t */
	const term = (t) => {
		if (t.type === 'var') vars.add(t.name);
		else if (t.type === 'const') consts.add(t.name);
		else {
			fns.set(t.name, t.args.length);
			t.args.forEach(term);
		}
	};
	/** @param {Formula} node */
	const walk = (node) => {
		if (node.type === 'pred') node.args.forEach(term);
		else if (node.type === 'not') walk(node.arg);
		else if (node.type === 'forall' || node.type === 'exists') walk(node.body);
		else if (node.type !== 'atom') {
			walk(node.left);
			walk(node.right);
		}
	};
	walk(formula);
	return { vars, consts, fns };
}

/**
 * Todas las biyecciones de `from` en `to` (listas del mismo tamaño).
 * @param {string[]} from
 * @param {string[]} to
 * @returns {Generator<Map<string, string>>}
 */
function* bijections(from, to) {
	if (from.length !== to.length) return;
	if (from.length === 0) {
		yield new Map();
		return;
	}
	const [first, ...rest] = from;
	for (const target of to) {
		for (const map of bijections(rest, to.filter((name) => name !== target))) {
			map.set(first, target);
			yield map;
		}
	}
}

/**
 * Cambia los nombres de los términos.
 * @param {Formula} formula
 * @param {Map<string, string>} names
 * @returns {Formula}
 */
function rename(formula, names) {
	/** @param {Term} t @returns {Term} */
	const term = (t) =>
		t.type === 'fn' ? { type: 'fn', name: names.get(t.name) ?? t.name, args: t.args.map(term) } : { ...t, name: names.get(t.name) ?? t.name };
	switch (formula.type) {
		case 'pred':
			return { type: 'pred', name: formula.name, args: formula.args.map(term) };
		case 'atom':
			return formula;
		case 'not':
			return { type: 'not', arg: rename(formula.arg, names) };
		case 'forall':
		case 'exists':
			return { type: formula.type, variable: names.get(formula.variable) ?? formula.variable, body: rename(formula.body, names) };
		default:
			return { type: formula.type, left: rename(formula.left, names), right: rename(formula.right, names) };
	}
}

/**
 * La matriz como enunciado: cada predicado con sus argumentos pasa a ser un átomo.
 * @param {Formula} formula
 * @returns {Formula}
 */
function asStatement(formula) {
	switch (formula.type) {
		case 'pred':
			return { type: 'atom', name: format(formula, 'estricto') };
		case 'atom':
			return formula;
		case 'not':
			return { type: 'not', arg: asStatement(formula.arg) };
		case 'forall':
		case 'exists':
			return asStatement(formula.body);
		default:
			return { type: formula.type, left: asStatement(formula.left), right: asStatement(formula.right) };
	}
}

/**
 * Si dos matrices son la misma salvo el nombre de las variables y de los símbolos de Skolem.
 * @param {Formula} original
 * @param {Formula} answer
 * @param {Formula} solution
 */
export function sameSkolem(original, answer, solution) {
	const base = symbolsOf(original);
	const a = symbolsOf(answer);
	const s = symbolsOf(solution);
	const skolemConsts = (/** @type {ReturnType<typeof symbolsOf>} */ x) => [...x.consts].filter((name) => !base.consts.has(name));
	const skolemFns = (/** @type {ReturnType<typeof symbolsOf>} */ x, /** @type {number} */ arity) =>
		[...x.fns].filter(([name, n]) => n === arity && !base.fns.has(name)).map(([name]) => name);
	const arities = [...new Set([...a.fns.values(), ...s.fns.values()])];
	const groups = [
		[[...a.vars], [...s.vars]],
		[skolemConsts(a), skolemConsts(s)],
		...arities.map((n) => [skolemFns(a, n), skolemFns(s, n)]),
	];
	const target = asStatement(solution);
	/** @param {number} k @param {Map<string, string>} names @returns {boolean} */
	const search = (k, names) => {
		if (k === groups.length) return difference(asStatement(rename(answer, names)), target) === null;
		for (const map of bijections(groups[k][0], groups[k][1])) {
			if (search(k + 1, new Map([...names, ...map]))) return true;
		}
		return false;
	};
	return search(0, new Map());
}

/** Formas con predicados (tema 9). */
export const QUANTIFIER_FORMS = /** @type {const} */ (['prenexa', 'fns']);

/** @param {string} form */
export const usesPredicates = (form) => /** @type {readonly string[]} */ (QUANTIFIER_FORMS).includes(form);

/**
 * Corrige una respuesta con la forma pedida.
 * @param {import('./formula.js').Formula} original
 * @param {import('./formula.js').Formula} answer
 * @param {string} form
 * @param {import('./formula.js').Formula} solution
 */
export function checkForm(original, answer, form, solution) {
	if (form === 'prenexa') return checkPrenex(original, answer);
	if (form === 'fns') return checkSkolem(original, answer, solution);
	return checkNormalForm(original, answer, /** @type {'fnc' | 'fnd'} */ (form));
}
