// @ts-check
// Ejercicio de resolución (tema 5): llegar a ■ con una resolución lineal a partir de un conjunto
// de cláusulas, escrita como en el temario (troncal, lateral, resolvente). Si el ejercicio da
// también el razonamiento, las cláusulas tienen que ser las de las premisas y la negación de la
// conclusión. La solución de ejemplo se comprueba al compilar (ver src/logic/resolution.js).
//
// Con `predicados` (tema 10), las cláusulas llevan predicados y cada fila de la solución tiene
// cuatro casillas: troncal, lateral, sustitución y resolvente. Entonces no se comprueba que las
// cláusulas salgan del razonamiento (la forma de Skolem no es equivalente): lo comprueba el
// generador de los ejercicios.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { checkResolution, ClauseError, parseClause, sameClause, variantClause } from '../logic/resolution.js';
import { parse, FormulaError } from '../logic/formula.js';
import { equivalent } from '../logic/semantics.js';

export const resolutionExercise = z
	.object({
		tipo: z.literal('resolucion'),
		...exerciseFields,
		/** Razonamiento del que salen las cláusulas (opcional). */
		premisas: z.array(z.string().min(1)).default([]),
		conclusion: z.string().min(1).optional(),
		/** El conjunto de cláusulas, en el orden en que se muestra. */
		clausulas: z.array(z.string().min(1)).min(1),
		/** Si las cláusulas llevan predicados y variables (tema 10). */
		predicados: z.boolean().default(false),
		/**
		 * Una resolución lineal correcta: filas [troncal, lateral, resolvente], o con predicados
		 * [troncal, lateral, sustitución, resolvente].
		 */
		solucion: z
			.array(z.union([z.tuple([z.string(), z.string().min(1), z.string().min(1)]), z.tuple([z.string(), z.string().min(1), z.string(), z.string().min(1)])]))
			.min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = resolutionProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['solucion'], message: problem });
	});

/** @param {import('../logic/formula.js').Formula[]} parts @returns {import('../logic/formula.js').Formula} */
const conjunction = (parts) => parts.reduce((left, right) => ({ type: 'and', left, right }));

/**
 * Problemas de un ejercicio de resolución, para detenerlos al compilar.
 * @param {{ premisas: string[]; conclusion?: string; clausulas: string[]; predicados?: boolean; solucion: string[][] }} exercise
 * @returns {string | null}
 */
export function resolutionProblem(exercise) {
	const predicates = exercise.predicados ?? false;
	const read = (/** @type {string} */ text) => parseClause(text, 'estricto', { predicates });
	try {
		const set = exercise.clausulas.map(read);
		if (exercise.solucion.some((row) => row.length !== (predicates ? 4 : 3))) {
			return predicates ? 'Con predicados, cada fila tiene cuatro casillas.' : 'Cada fila tiene tres casillas.';
		}
		if (exercise.conclusion && !predicates) {
			const argument = conjunction([...exercise.premisas.map((text) => parse(text, 'estricto')), { type: 'not', arg: parse(exercise.conclusion, 'estricto') }]);
			const clauses = conjunction(exercise.clausulas.map((text) => parse(text, 'estricto')));
			if (!equivalent(argument, clauses)) return 'Las cláusulas no equivalen a las premisas con la conclusión negada.';
		}
		const rows = exercise.solucion.map((row) =>
			predicates
				? { troncal: row[0], lateral: row[1], sustitucion: row[2], resolvente: row[3] }
				: { troncal: row[0], lateral: row[1], resolvente: row[2] },
		);
		const same = predicates ? variantClause : sameClause;
		for (let index = 1; index < rows.length; index++) {
			if (rows[index].troncal && !same(read(rows[index].troncal), read(rows[index - 1].resolvente))) {
				return `En la fila ${index + 1}, la troncal tiene que ser la resolvente anterior.`;
			}
		}
		const result = checkResolution(set, rows, { predicates });
		if (!result.ok) return `La solución falla en la fila ${result.row + 1}: ${result.code} ${JSON.stringify(result.details ?? {})}`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee igual en todos los convenios: ${error.message}`;
		if (error instanceof ClauseError) return 'Alguna cláusula no es una disyunción de literales.';
		throw error;
	}
}
