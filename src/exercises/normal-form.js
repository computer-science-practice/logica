// @ts-check
// Ejercicio de forma normal: escribir un enunciado equivalente al dado en FNC o en FND (tema 4),
// o una fórmula con predicados en forma prenexa o en forma normal de Skolem (tema 9). Se corrige
// por equivalencia y por la forma (ver src/logic/normal-form.js y src/logic/skolem.js); la FNS, por
// comparación con la solución. La solución de ejemplo se comprueba al compilar.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { FORMS } from '../logic/normal-form.js';
import { checkForm, QUANTIFIER_FORMS, usesPredicates } from '../logic/skolem.js';
import { parse, FormulaError } from '../logic/formula.js';

export const normalFormExercise = z
	.object({
		tipo: z.literal('forma'),
		...exerciseFields,
		/** Enunciado (o fórmula) de partida, con el convenio estricto. */
		formula: z.string().min(1),
		forma: z.enum([...FORMS, ...QUANTIFIER_FORMS]),
		/** Una respuesta correcta, con el convenio estricto. */
		solucion: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		try {
			const options = { predicates: usesPredicates(exercise.forma) };
			const solution = parse(exercise.solucion, 'estricto', options);
			const result = checkForm(parse(exercise.formula, 'estricto', options), solution, exercise.forma, solution);
			if (result.result !== 'correct') {
				context.addIssue({ code: 'custom', path: ['solucion'], message: `La solución no vale: ${JSON.stringify(result)}` });
			}
		} catch (error) {
			if (!(error instanceof FormulaError)) throw error;
			context.addIssue({ code: 'custom', path: ['formula'], message: `Una fórmula no se lee igual en todos los convenios: ${error.message}` });
		}
	});
