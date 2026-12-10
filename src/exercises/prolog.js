// @ts-check
// Ejercicios de Prolog (tema 11), corregidos con el intérprete (ver src/logic/prolog.js):
//
// - `consulta`: un programa y una consulta; el alumno dice qué responde Prolog (sí o no, o los
//   valores de las variables en cada respuesta, en orden).
// - `programa`: un programa de partida y una relación que definir; vale cualquier definición que dé
//   las mismas respuestas que la solución a las consultas de prueba.
//
// Al compilar se comprueba que todo se lee, que las consultas terminan y que las respuestas son
// pocas y sin variables sueltas (para que se puedan escribir).

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { ask, checkProgram, parseProgram, parseQuery, PrologError, queryAnswers } from '../logic/prolog.js';

/** Como mucho, tantas respuestas en un ejercicio de consulta. */
export const MAX_ANSWERS = 6;

export const prologQueryExercise = z
	.object({
		tipo: z.literal('consulta'),
		...exerciseFields,
		/** Hechos y reglas. */
		programa: z.string().min(1),
		/** La consulta, sin `?-` ni punto. */
		consulta: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = queryProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['consulta'], message: problem });
	});

/**
 * @param {{ programa: string; consulta: string }} exercise
 * @returns {string | null}
 */
export function queryProblem(exercise) {
	try {
		parseProgram(exercise.programa);
		parseQuery(exercise.consulta);
		const { answers, complete } = queryAnswers(exercise.programa, exercise.consulta);
		if (!complete) return 'La consulta no termina (o tiene demasiadas respuestas).';
		if (answers.length > MAX_ANSWERS) return `La consulta tiene ${answers.length} respuestas: como mucho, ${MAX_ANSWERS}.`;
		if (answers.some((row) => row.some((value) => /(^|[(, ])_/.test(value)))) return 'Alguna respuesta tiene variables sueltas.';
		return null;
	} catch (error) {
		if (error instanceof PrologError) return `No se lee: ${error.message}`;
		throw error;
	}
}

export const prologProgramExercise = z
	.object({
		tipo: z.literal('programa'),
		...exerciseFields,
		/** Hechos (y reglas) de partida; puede no haber. */
		programa: z.string().default(''),
		/** Consultas de prueba, sin `?-` ni punto. */
		pruebas: z.array(z.string().min(1)).min(1),
		/** Una definición correcta. */
		solucion: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = programProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['solucion'], message: problem });
	});

/**
 * @param {{ programa: string; pruebas: string[]; solucion: string }} exercise
 * @returns {string | null}
 */
export function programProblem(exercise) {
	try {
		const check = checkProgram(exercise.programa, exercise.solucion, exercise.solucion, exercise.pruebas);
		if (check.result === 'error') return `La solución no se lee: ${check.error.message}`;
		if (check.result === 'loop') return `Con la solución, "${check.query}" no termina.`;
		// Sin escribir nada, alguna prueba tiene que fallar: si no, el ejercicio no comprueba nada.
		const empty = exercise.pruebas.every((test) => {
			const without = ask(exercise.programa || 'sin_nada_que_ver.', test);
			const withSolution = ask(`${exercise.programa}\n${exercise.solucion}`, test);
			return without.answers.length === withSolution.answers.length;
		});
		if (empty) return 'Las pruebas dan lo mismo sin escribir nada: no comprueban la definición.';
		return null;
	} catch (error) {
		if (error instanceof PrologError) return `No se lee: ${error.message}`;
		throw error;
	}
}
