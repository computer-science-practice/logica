// @ts-check
// Ejercicio de interpretación (tema 7): dar un contraejemplo de un razonamiento con predicados
// construyendo una interpretación: dominio de 1 a 3 objetos, valor de cada predicado con cada
// objeto (o pareja de objetos) y objeto de cada constante. Vale cualquier contraejemplo. La
// solución de ejemplo se comprueba al compilar.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { parse, FormulaError } from '../logic/formula.js';
import { evaluateIn, signatureOf } from '../logic/models.js';
import { freeVariables } from '../logic/deduction.js';

/** Dominio más grande que se puede construir en el ejercicio. */
export const MAX_DOMAIN = 3;

export const modelExercise = z
	.object({
		tipo: z.literal('modelo'),
		...exerciseFields,
		premisas: z.array(z.string().min(1)).min(1),
		conclusion: z.string().min(1),
		/** Un contraejemplo: tamaño del dominio, tuplas verdaderas de cada predicado ("1" o "1,2") y constantes. */
		solucion: z
			.object({
				dominio: z.number().int().min(1).max(MAX_DOMAIN),
				predicados: z.record(z.string(), z.array(z.string())).default({}),
				constantes: z.record(z.string(), z.number().int().min(1)).default({}),
			})
			.strict(),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = modelProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['solucion'], message: problem });
	});

/**
 * La solución como interpretación de models.js.
 * @param {{ dominio: number; predicados: Record<string, string[]>; constantes: Record<string, number> }} solution
 * @returns {import('../logic/models.js').Model}
 */
export function solutionModel(solution) {
	return {
		size: solution.dominio,
		preds: Object.fromEntries(Object.entries(solution.predicados).map(([name, keys]) => [name, new Set(keys.map((key) => key.replace(/\s+/g, '')))])),
		consts: solution.constantes,
		atoms: {},
	};
}

/**
 * @param {{ premisas: string[]; conclusion: string; solucion: { dominio: number; predicados: Record<string, string[]>; constantes: Record<string, number> } }} exercise
 * @returns {string | null}
 */
export function modelProblem(exercise) {
	try {
		const read = (/** @type {string} */ text) => parse(text, 'estricto', { predicates: true });
		const premises = exercise.premisas.map(read);
		const conclusion = read(exercise.conclusion);
		const all = [...premises, conclusion];
		if (all.some((formula) => freeVariables(formula).size > 0)) return 'Las fórmulas tienen que ser cerradas.';
		const signature = signatureOf(...all);
		if (signature.atoms.length > 0) return 'Usa solo predicados con argumentos, no átomos sueltos.';
		if (Object.values(signature.preds).some((arity) => arity > 2)) return 'Como mucho, predicados de dos argumentos.';
		const model = solutionModel(exercise.solucion);
		for (const name of signature.consts) {
			const object = model.consts[name];
			if (!object || object > model.size) return `Falta el objeto de la constante ${name}, o no está en el dominio.`;
		}
		const failing = premises.findIndex((premise) => !evaluateIn(premise, model));
		if (failing !== -1) return `La premisa ${failing + 1} es falsa en la solución.`;
		if (evaluateIn(conclusion, model)) return 'La conclusión es verdadera en la solución.';
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee igual en todos los convenios: ${error.message}`;
		if (error instanceof Error) return error.message;
		throw error;
	}
}
