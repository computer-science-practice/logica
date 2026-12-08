// @ts-check
// Ejercicio de unificación (tema 10): dar un unificador de dos fórmulas atómicas o decir que no
// son unificables. Vale cualquier unificador; si no es el más general, se avisa. La solución es
// el unificador del algoritmo del temario y se comprueba al compilar.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { parse, FormulaError } from '../logic/formula.js';
import { checkUnification, formatSubstitution, unify } from '../logic/unification.js';

export const unificationExercise = z
	.object({
		tipo: z.literal('unificacion'),
		...exerciseFields,
		/** Las dos fórmulas atómicas. */
		formulas: z.tuple([z.string().min(1), z.string().min(1)]),
		/** Si se pueden unificar. */
		unificable: z.boolean(),
		/** El unificador más general, si se pueden unificar. */
		solucion: z.string().optional(),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = unificationProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['solucion'], message: problem });
	});

/**
 * Problemas de un ejercicio de unificación, para detenerlos al compilar.
 * @param {{ formulas: [string, string]; unificable: boolean; solucion?: string }} exercise
 * @returns {string | null}
 */
export function unificationProblem(exercise) {
	const [first, second] = exercise.formulas;
	try {
		const mgu = unify(parse(first, 'estricto', { predicates: true }), parse(second, 'estricto', { predicates: true }));
		if (!mgu !== !exercise.unificable) return exercise.unificable ? 'Las fórmulas no son unificables.' : `Las fórmulas son unificables con ${formatSubstitution(mgu ?? new Map())}.`;
		if (!exercise.unificable) return exercise.solucion ? 'Si no son unificables, no hay solución.' : null;
		if (!exercise.solucion) return 'Falta el unificador.';
		const check = checkUnification(first, second, exercise.solucion);
		if (check.result !== 'correct') return `La solución no unifica las fórmulas: ${JSON.stringify(check)}`;
		if (!check.general) return `La solución no es el unificador más general: ${check.mgu}.`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee: ${error.message}`;
		throw error;
	}
}
