// @ts-check
// Ejercicios de tabla de verdad: qué columnas lleva la tabla y cuáles rellena el alumno. La
// tabla se calcula con el intérprete, así que el YAML solo da la fórmula.

import { parse, FormulaError } from './formula.js';
import { atoms, interpretations, subformulas, evaluate } from './semantics.js';

/** @typedef {import('./formula.js').Formula} Formula */

/** Más átomos haría tablas de 32 filas o más: demasiado para rellenar a mano. */
export const MAX_TABLE_ATOMS = 4;

/**
 * Qué columnas se rellenan:
 * - `final`: solo la del enunciado, sin columnas intermedias.
 * - `pasos`: las intermedias aparecen ya calculadas y se rellena la final.
 * - `todas`: se rellenan las intermedias y la final.
 */
export const TABLE_MODES = /** @type {const} */ (['final', 'pasos', 'todas']);

/**
 * @typedef {{ formula: Formula; values: boolean[]; fill: boolean }} TableColumn
 * @typedef {{ atoms: string[]; rows: boolean[][]; columns: TableColumn[] }} TableLayout
 */

/**
 * Tabla de un ejercicio: valores de los átomos por fila y columnas a mostrar.
 * @param {string} text Fórmula con el convenio estricto.
 * @param {(typeof TABLE_MODES)[number]} mode
 * @returns {TableLayout}
 */
export function tableLayout(text, mode) {
	const formula = parse(text, 'estricto');
	const names = atoms(formula);
	const all = [...interpretations(names)];
	const parts = mode === 'final' ? [formula] : subformulas(formula);
	return {
		atoms: names,
		rows: all.map((interpretation) => names.map((name) => interpretation[name])),
		columns: parts.map((part, index) => ({
			formula: part,
			values: all.map((interpretation) => evaluate(part, interpretation)),
			fill: mode === 'todas' || index === parts.length - 1,
		})),
	};
}

/**
 * Corrige las casillas: `answers[c][r]` es lo que puso el alumno en la columna rellenable `c`,
 * fila `r` (`null` si la dejó vacía). Devuelve si cada casilla está bien y la nota.
 * @param {(boolean | null)[][]} answers
 * @param {boolean[][]} solutions
 */
export function gradeTable(answers, solutions) {
	const marks = solutions.map((column, c) => column.map((value, r) => answers[c]?.[r] === value));
	const cells = marks.flat();
	const right = cells.filter(Boolean).length;
	return { marks, correct: right === cells.length, score: right / cells.length };
}

/**
 * Problemas de la fórmula de un ejercicio, para detenerlos al compilar.
 * @param {string} text
 * @returns {string | null}
 */
export function tableProblem(text) {
	try {
		const formula = parse(text, 'estricto');
		const count = atoms(formula).length;
		if (count > MAX_TABLE_ATOMS) return `La tabla tendría ${2 ** count} filas: como mucho ${MAX_TABLE_ATOMS} átomos.`;
		return null;
	} catch (error) {
		if (error instanceof FormulaError) return `La fórmula no se lee igual en todos los convenios: ${error.message}`;
		throw error;
	}
}
