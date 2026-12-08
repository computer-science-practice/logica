// @ts-check
// Formas normales (tema 4): reconocer si un enunciado está en forma normal conjuntiva (FNC) o
// disyuntiva (FND) y corregir una respuesta: tiene que ser equivalente al enunciado de partida y
// estar en la forma pedida. Vale cualquier FNC (o FND) equivalente, simplificada o no.

import { difference, evaluate } from './semantics.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./semantics.js').Interpretation} Interpretation */

/** Formas que se pueden pedir. */
export const FORMS = /** @type {const} */ (['fnc', 'fnd']);

/** Átomo de enunciados o predicado con sus argumentos (las formas del tema 9 usan predicados). */
const isAtomic = (/** @type {Formula} */ formula) => formula.type === 'atom' || formula.type === 'pred';

/** @param {Formula} formula */
export const isLiteral = (formula) => isAtomic(formula) || (formula.type === 'not' && isAtomic(formula.arg));

/**
 * Partes de una cadena de la misma conectiva: `A ∧ B ∧ C` → [A, B, C].
 * @param {Formula} formula
 * @param {'and' | 'or'} op
 * @returns {Formula[]}
 */
export function chain(formula, op) {
	if (formula.type !== op) return [formula];
	const node = /** @type {Extract<Formula, { type: 'and' | 'or' }>} */ (formula);
	return [...chain(node.left, op), ...chain(node.right, op)];
}

/**
 * Por qué un enunciado no está en la forma pedida, o null si lo está.
 * - `connective`: tiene `→` o `↔`.
 * - `negation`: hay una negación delante de algo que no es un átomo.
 * - `nesting`: las conectivas están al revés (una `∧` dentro de una disyunción en la FNC, o una
 *   `∨` dentro de una conjunción en la FND).
 * @param {Formula} formula
 * @param {(typeof FORMS)[number]} form
 * @returns {'connective' | 'negation' | 'nesting' | null}
 */
export function formProblem(formula, form) {
	/** @param {Formula} node @returns {'connective' | 'negation' | null} */
	const basic = (node) => {
		if (node.type === 'imp' || node.type === 'iff') return 'connective';
		if (node.type === 'not') return isAtomic(node.arg) ? null : 'negation';
		if (node.type === 'and' || node.type === 'or') return basic(node.left) ?? basic(node.right);
		return null;
	};
	const problem = basic(formula);
	if (problem) return problem;
	const [outer, inner] = form === 'fnc' ? /** @type {const} */ (['and', 'or']) : /** @type {const} */ (['or', 'and']);
	const ok = chain(formula, outer).every((part) => chain(part, inner).every(isLiteral));
	return ok ? null : 'nesting';
}

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'different'; interpretation: Interpretation; answer: boolean; original: boolean }
 *   | { result: 'not-form'; reason: 'connective' | 'negation' | 'nesting' }} NormalFormCheck
 */

/**
 * Corrige una respuesta: primero que sea equivalente; después, que esté en la forma pedida.
 * @param {Formula} original
 * @param {Formula} answer
 * @param {(typeof FORMS)[number]} form
 * @returns {NormalFormCheck}
 */
export function checkNormalForm(original, answer, form) {
	const interpretation = difference(answer, original);
	if (interpretation) {
		return { result: 'different', interpretation, answer: evaluate(answer, interpretation), original: evaluate(original, interpretation) };
	}
	const reason = formProblem(answer, form);
	return reason ? { result: 'not-form', reason } : { result: 'correct' };
}
