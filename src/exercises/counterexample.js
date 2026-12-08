// @ts-check
// Ejercicio de contraejemplo: un razonamiento (premisas y conclusión, con el convenio estricto)
// del que el alumno da un contraejemplo o dice que es válido (ver src/logic/counterexample.js).

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { argumentProblem } from '../logic/counterexample.js';

export const counterexampleExercise = z
	.object({
		tipo: z.literal('contraejemplo'),
		...exerciseFields,
		premisas: z.array(z.string().min(1)).min(1),
		conclusion: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = argumentProblem(exercise.premisas, exercise.conclusion);
		if (problem) context.addIssue({ code: 'custom', path: ['premisas'], message: problem });
	});
