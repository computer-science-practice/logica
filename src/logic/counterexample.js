// @ts-check
// Ejercicios de contraejemplo: dado un razonamiento, el alumno da una interpretación que lo
// refute o dice que es válido. Vale cualquier contraejemplo, no uno concreto.

import { parse, FormulaError } from './formula.js';
import { atoms, counterexample, evaluate } from './semantics.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./semantics.js').Interpretation} Interpretation */

/** Más átomos haría el ejercicio una búsqueda a ciegas. */
export const MAX_ARGUMENT_ATOMS = 5;

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'missing'; missing: string[] }
 *   | { result: 'premise-false'; premise: number }
 *   | { result: 'conclusion-true' }
 *   | { result: 'not-valid' }
 *   | { result: 'valid' }} CounterexampleCheck
 */

/**
 * Corrige la respuesta: `{ valid: true }` si el alumno dice que es válido, o la interpretación
 * que propone (puede faltar algún átomo).
 * @param {Formula[]} premises
 * @param {Formula} conclusion
 * @param {{ valid: true } | { interpretation: Partial<Interpretation> }} answer
 * @returns {CounterexampleCheck}
 */
export function checkCounterexample(premises, conclusion, answer) {
	const isValid = counterexample(premises, conclusion) === null;
	if ('valid' in answer) return isValid ? { result: 'correct' } : { result: 'not-valid' };
	if (isValid) return { result: 'valid' };
	const names = atoms(...premises, conclusion);
	const missing = names.filter((name) => typeof answer.interpretation[name] !== 'boolean');
	if (missing.length > 0) return { result: 'missing', missing };
	const interpretation = /** @type {Interpretation} */ (answer.interpretation);
	const premise = premises.findIndex((formula) => !evaluate(formula, interpretation));
	if (premise !== -1) return { result: 'premise-false', premise };
	if (evaluate(conclusion, interpretation)) return { result: 'conclusion-true' };
	return { result: 'correct' };
}

/**
 * Problemas de un razonamiento, para detenerlos al compilar.
 * @param {string[]} premises
 * @param {string} conclusion
 * @returns {string | null}
 */
export function argumentProblem(premises, conclusion) {
	try {
		const formulas = [...premises, conclusion].map((text) => parse(text, 'estricto'));
		const count = atoms(...formulas).length;
		if (count > MAX_ARGUMENT_ATOMS) return `Demasiados átomos (${count}): como mucho ${MAX_ARGUMENT_ATOMS}.`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee igual en todos los convenios: ${error.message}`;
		throw error;
	}
}
