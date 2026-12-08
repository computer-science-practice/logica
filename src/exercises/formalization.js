// @ts-check
// Ejercicio de formalización: un diccionario de átomos y una o varias frases (sueltas, o las
// premisas y la conclusión de un razonamiento), cada una con su solución. Se corrige por
// equivalencia (ver src/logic/formalization.js).
//
// Las soluciones se escriben con el convenio estricto: al compilar se comprueba que se lean
// igual en todos los convenios y que solo usen átomos del diccionario.

import { z } from 'astro/zod';
import { exerciseFields, text } from '@computer-science-practice/toolkit/exercises';
import { solutionProblem } from '../logic/formalization.js';

export const formalizationExercise = z
	.object({
		tipo: z.literal('formalizacion'),
		...exerciseFields,
		/** Átomos del ejercicio y la frase que formaliza cada uno. */
		diccionario: z
			.array(z.object({ atomo: z.string().regex(/^[A-Z][0-9]*$/), significado: text }).strict())
			.min(1),
		frases: z
			.array(
				z
					.object({
						texto: text,
						/** En un razonamiento: si la frase es una premisa o la conclusión. */
						rol: z.enum(['premisa', 'conclusion']).optional(),
						/** Fórmula, con el convenio estricto. */
						solucion: z.string().min(1),
					})
					.strict(),
			)
			.min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const dictionary = exercise.diccionario.map((entry) => entry.atomo);
		if (new Set(dictionary).size !== dictionary.length) {
			context.addIssue({ code: 'custom', path: ['diccionario'], message: 'Hay átomos repetidos en el diccionario.' });
		}
		exercise.frases.forEach((sentence, index) => {
			const problem = solutionProblem(sentence.solucion, dictionary);
			if (problem) context.addIssue({ code: 'custom', path: ['frases', index, 'solucion'], message: problem });
		});
		const roles = exercise.frases.map((sentence) => sentence.rol);
		if (roles.some(Boolean) && !roles.every(Boolean)) {
			context.addIssue({ code: 'custom', path: ['frases'], message: 'Si una frase lleva rol, todas lo llevan.' });
		}
		if (roles.some(Boolean) && roles.filter((role) => role === 'conclusion').length !== 1) {
			context.addIssue({ code: 'custom', path: ['frases'], message: 'Un razonamiento tiene exactamente una conclusión.' });
		}
	});
