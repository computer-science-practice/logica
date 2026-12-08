// @ts-check
// Ejercicio de forma normal (tema 4): escribir un enunciado equivalente al dado en FNC o en FND.
// Se corrige por equivalencia y por la forma (ver src/logic/normal-form.js). La solución de
// ejemplo se comprueba al compilar.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { checkNormalForm, FORMS } from '../logic/normal-form.js';
import { parse, FormulaError } from '../logic/formula.js';

export const normalFormExercise = z
	.object({
		tipo: z.literal('forma'),
		...exerciseFields,
		/** Enunciado de partida, con el convenio estricto. */
		formula: z.string().min(1),
		forma: z.enum(FORMS),
		/** Una respuesta correcta, con el convenio estricto. */
		solucion: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		try {
			const result = checkNormalForm(parse(exercise.formula, 'estricto'), parse(exercise.solucion, 'estricto'), exercise.forma);
			if (result.result !== 'correct') {
				context.addIssue({ code: 'custom', path: ['solucion'], message: `La solución no vale: ${JSON.stringify(result)}` });
			}
		} catch (error) {
			if (!(error instanceof FormulaError)) throw error;
			context.addIssue({ code: 'custom', path: ['formula'], message: `Una fórmula no se lee igual en todos los convenios: ${error.message}` });
		}
	});
