// @ts-check
// Ejercicio de construir un árbol semántico (tema 12): de un razonamiento (`premisas` y `conclusion`; el
// árbol empieza con las premisas y la conclusión negada) o de unas `formulas`, para ver si pueden ser
// verdaderas a la vez. No lleva solución escrita: la calcula el resolutor (ver src/logic/tableau.js), y
// por eso el árbol tiene que terminar y no ser demasiado grande.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { FormulaError } from '../logic/formula.js';
import { solve } from '../logic/tableau.js';
import { initialFrom } from '../logic/tableau-view.js';

/** Fórmulas y ramas que caben sin que el árbol sea pesado de escribir. */
export const MAX_NODES = 26;
export const MAX_BRANCHES = 8;

export const tableauExercise = z
	.object({
		tipo: z.literal('arbol'),
		...exerciseFields,
		premisas: z.array(z.string().min(1)).default([]),
		conclusion: z.string().min(1).optional(),
		formulas: z.array(z.string().min(1)).min(1).optional(),
		/** Si las fórmulas llevan predicados y cuantificadores. */
		predicados: z.boolean().default(false),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = tableauProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: [exercise.conclusion ? 'conclusion' : 'formulas'], message: problem });
	});

/**
 * @param {{ premisas: string[]; conclusion?: string; formulas?: string[]; predicados: boolean }} exercise
 * @returns {string | null}
 */
export function tableauProblem(exercise) {
	if ((exercise.conclusion === undefined) === (exercise.formulas === undefined)) return 'Lleva `conclusion` o `formulas`, una de las dos.';
	try {
		const tree = solve(initialFrom(exercise).initial);
		if (!tree) return 'El árbol no termina.';
		const leaves = tree.nodes.filter((node) => node.children.length === 0).length;
		if (tree.nodes.length > MAX_NODES) return `El árbol tiene ${tree.nodes.length} fórmulas: como mucho ${MAX_NODES}.`;
		if (leaves > MAX_BRANCHES) return `El árbol tiene ${leaves} ramas: como mucho ${MAX_BRANCHES}.`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee: ${error.message}`;
		throw error;
	}
}
