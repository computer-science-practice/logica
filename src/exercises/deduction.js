// @ts-check
// Ejercicio de deducción natural (temas 3 y 8): demostrar la conclusión a partir de las premisas
// (o un teorema, sin premisas) con las reglas permitidas. Se corrige línea a línea
// (ver src/logic/deduction.js). La solución de ejemplo se escribe como en el temario y se
// comprueba al compilar.

import { z } from 'astro/zod';
import { exerciseFields } from '@computer-science-practice/toolkit/exercises';
import { checkDeduction, parseProof, RULE_GROUPS } from '../logic/deduction.js';
import { parse, FormulaError } from '../logic/formula.js';

const GROUPS = /** @type {[keyof typeof RULE_GROUPS, ...(keyof typeof RULE_GROUPS)[]]} */ (Object.keys(RULE_GROUPS));

export const deductionExercise = z
	.object({
		tipo: z.literal('deduccion'),
		...exerciseFields,
		premisas: z.array(z.string().min(1)).default([]),
		conclusion: z.string().min(1),
		/** Lógica de predicados (cuantificadores). */
		predicados: z.boolean().default(false),
		/** Grupos de reglas que se pueden usar. */
		reglas: z.array(z.enum(GROUPS)).min(1).default(['basicas']),
		/** Una demostración correcta, escrita como en el temario. */
		solucion: z.string().min(1),
	})
	.strict()
	.superRefine((exercise, context) => {
		const problem = deductionProblem(exercise);
		if (problem) context.addIssue({ code: 'custom', path: ['solucion'], message: problem });
	});

/**
 * Reglas permitidas en un ejercicio.
 * @param {(keyof typeof RULE_GROUPS)[]} groups
 */
export const allowedRules = (groups) => groups.flatMap((group) => RULE_GROUPS[group]);

/**
 * Problemas de un ejercicio de deducción, para detenerlos al compilar.
 * @param {{ premisas: string[]; conclusion: string; predicados: boolean; reglas: (keyof typeof RULE_GROUPS)[]; solucion: string }} exercise
 * @returns {string | null}
 */
export function deductionProblem(exercise) {
	const predicates = exercise.predicados;
	try {
		const premises = exercise.premisas.map((text) => parse(text, 'estricto', { predicates }));
		const conclusion = parse(exercise.conclusion, 'estricto', { predicates });
		const lines = parseProof(exercise.solucion);
		// La solución empieza con las premisas, en orden (en el ejercicio ya vienen puestas).
		const start = lines.slice(0, exercise.premisas.length);
		const inOrder = start.length === exercise.premisas.length && start.every((line, index) => line.rule === 'P' && line.depth === 0 && line.formula === exercise.premisas[index]);
		if (!inOrder) return 'La solución tiene que empezar con las premisas, en el mismo orden y escritas igual.';
		if (lines.slice(exercise.premisas.length).some((line) => line.rule === 'P')) return 'Después de las premisas no puede haber más líneas P.';
		const result = checkDeduction(premises, conclusion, lines, { predicates, rules: allowedRules(exercise.reglas) });
		if (!result.ok) return `La solución falla en la línea ${result.line + 1}: ${result.code} ${JSON.stringify(result.details ?? {})}`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `Una fórmula no se lee igual en todos los convenios: ${error.message}`;
		if (error instanceof Error) return error.message;
		throw error;
	}
}
