// @ts-check
// Corrección de los ejercicios de formalización: una respuesta vale si es equivalente a la
// solución (misma tabla de verdad), no si se escribe igual. Así `¬(P ∧ Q)` y `¬P ∨ ¬Q` son la
// misma respuesta, y da igual el convenio de prioridad con el que se escriba.

import { parse, FormulaError } from './formula.js';
import { atoms, difference, evaluate } from './semantics.js';
import { arityClashes, differenceIn, evaluateIn, signatureOf } from './models.js';
import { freeVariables } from './deduction.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./semantics.js').Interpretation} Interpretation */

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'unknown-atoms'; unknown: string[] }
 *   | { result: 'different'; interpretation: Interpretation; answer: boolean; solution: boolean }
 *   | { result: 'free'; variables: string[] }
 *   | { result: 'different-model'; model: import('./models.js').Model; answer: boolean; solution: boolean }} SentenceCheck
 */

/**
 * Símbolos de un diccionario de predicados: `E(x)`, `A(x, y)` → predicados con su número de
 * argumentos; `a` → constante; `P` → átomo sin argumentos.
 * @param {string[]} dictionary
 */
export function dictionarySymbols(dictionary) {
	/** @type {Record<string, number>} */
	const preds = {};
	const consts = [];
	for (const entry of dictionary) {
		const match = entry.match(/^([A-Z][0-9]*)(?:\((.*)\))?$/);
		if (match) preds[match[1]] = match[2] === undefined ? 0 : match[2].split(',').length;
		else consts.push(entry);
	}
	return { preds, consts };
}

/**
 * Símbolos de una fórmula de predicados que no están en el diccionario (o con otro número de
 * argumentos), escritos como `E/2` si el problema es el número.
 * @param {Formula} formula
 * @param {string[]} dictionary
 */
export function unknownSymbols(formula, dictionary) {
	const known = dictionarySymbols(dictionary);
	const signature = signatureOf(formula);
	const unknown = [
		...signature.atoms.filter((name) => known.preds[name] !== 0),
		...Object.entries(signature.preds).filter(([name, arity]) => known.preds[name] !== arity).map(([name]) => name),
		...signature.consts.filter((name) => !known.consts.includes(name)),
		...arityClashes(formula),
	];
	return [...new Set(unknown)];
}

/**
 * Compara una respuesta de predicados con su solución: símbolos del diccionario, fórmula cerrada
 * y mismo valor en todas las interpretaciones pequeñas (ver models.js).
 * @param {Formula} answer
 * @param {Formula} solution
 * @param {string[]} dictionary
 * @returns {SentenceCheck}
 */
export function checkPredicateSentence(answer, solution, dictionary) {
	const unknown = unknownSymbols(answer, dictionary);
	if (unknown.length > 0) return { result: 'unknown-atoms', unknown };
	const free = [...freeVariables(answer)];
	if (free.length > 0) return { result: 'free', variables: free.sort() };
	const model = differenceIn(answer, solution);
	if (!model) return { result: 'correct' };
	return { result: 'different-model', model, answer: evaluateIn(answer, model), solution: evaluateIn(solution, model) };
}

/**
 * Compara la respuesta de una frase con su solución.
 * @param {Formula} answer Fórmula del alumno (ya leída con su convenio).
 * @param {Formula} solution
 * @param {string[]} dictionary Átomos del ejercicio.
 * @returns {SentenceCheck}
 */
export function checkSentence(answer, solution, dictionary) {
	const unknown = atoms(answer).filter((name) => !dictionary.includes(name));
	if (unknown.length > 0) return { result: 'unknown-atoms', unknown };
	const interpretation = difference(answer, solution);
	if (!interpretation) return { result: 'correct' };
	return {
		result: 'different',
		interpretation,
		answer: evaluate(answer, interpretation),
		solution: evaluate(solution, interpretation),
	};
}

/**
 * Problemas de la solución de una frase, para detenerlos al compilar: que no se lea igual en
 * todos los convenios (se escribe con el estricto) o que use átomos fuera del diccionario.
 * @param {string} solution
 * @param {string[]} dictionary
 * @returns {string | null} Descripción del problema, o `null` si está bien.
 */
export function solutionProblem(solution, dictionary, { predicates = false } = {}) {
	let formula;
	try {
		formula = parse(solution, 'estricto', { predicates });
	} catch (error) {
		if (error instanceof FormulaError) {
			return `la solución «${solution}» no se lee igual en todos los convenios o tiene un error: ${error.message}`;
		}
		throw error;
	}
	if (predicates) {
		const unknown = unknownSymbols(formula, dictionary);
		if (unknown.length > 0) return `la solución «${solution}» usa símbolos que no están en el diccionario: ${unknown.join(', ')}`;
		const free = [...freeVariables(formula)];
		if (free.length > 0) return `la solución «${solution}» tiene variables libres: ${free.join(', ')}`;
		return null;
	}
	const unknown = atoms(formula).filter((name) => !dictionary.includes(name));
	if (unknown.length > 0) return `la solución «${solution}» usa átomos que no están en el diccionario: ${unknown.join(', ')}`;
	return null;
}
