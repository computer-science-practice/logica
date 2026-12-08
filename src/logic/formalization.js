// @ts-check
// Corrección de los ejercicios de formalización: una respuesta vale si es equivalente a la
// solución (misma tabla de verdad), no si se escribe igual. Así `¬(P ∧ Q)` y `¬P ∨ ¬Q` son la
// misma respuesta, y da igual el convenio de prioridad con el que se escriba.

import { parse, FormulaError } from './formula.js';
import { atoms, difference, evaluate } from './semantics.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./semantics.js').Interpretation} Interpretation */

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'unknown-atoms'; unknown: string[] }
 *   | { result: 'different'; interpretation: Interpretation; answer: boolean; solution: boolean }} SentenceCheck
 */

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
export function solutionProblem(solution, dictionary) {
	let formula;
	try {
		formula = parse(solution, 'estricto');
	} catch (error) {
		if (error instanceof FormulaError) {
			return `la solución «${solution}» no se lee igual en todos los convenios o tiene un error: ${error.message}`;
		}
		throw error;
	}
	const unknown = atoms(formula).filter((name) => !dictionary.includes(name));
	if (unknown.length > 0) return `la solución «${solution}» usa átomos que no están en el diccionario: ${unknown.join(', ')}`;
	return null;
}
