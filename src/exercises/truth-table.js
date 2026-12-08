// @ts-check
// Ejercicio de tabla de verdad: una fórmula (con el convenio estricto) cuya tabla completa el
// alumno. La tabla y la solución las calcula el intérprete (ver src/logic/truth-table.js).

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { TABLE_MODES, tableProblem } from '../logic/truth-table.js';

export const truthTableExercise = z
	.object({
		tipo: z.literal('tabla'),
		...exerciseFields,
		/** Fórmula, con el convenio estricto; como mucho cuatro átomos. */
		formula: z.string().min(1),
		/** Qué columnas se rellenan: solo la final, la final con los pasos dados, o todas. */
		columnas: z.enum(TABLE_MODES).default('final'),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = tableProblem(exercise.formula);
		if (problem) context.addIssue({ code: 'custom', path: ['formula'], message: problem });
	});
