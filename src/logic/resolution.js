// @ts-check
// Resolución (tema 5): cláusulas, la regla de resolución y la corrección de una resolución
// lineal escrita como en el temario, una fila por paso (troncal, lateral, resolvente).
//
// Una cláusula se guarda como la lista ordenada de sus literales (`P`, `¬Q`…), sin repeticiones:
// el orden en que se escriben no importa. La cláusula vacía es la lista vacía y se escribe ■.
// No se exige eliminar el literal de más a la derecha: vale cualquier pareja de contrarios.
//
// Con predicados (tema 10), cada paso lleva además la sustitución que se aplica a la troncal y a
// la lateral antes de resolver (ver src/logic/unification.js). Las variables de cada cláusula
// son independientes, así que la primera troncal y las laterales pueden escribirse con las
// variables renombradas, y una resolvente renombrada también vale.

import { format, parse } from './formula.js';
import { chain, isLiteral } from './normal-form.js';
import { applyFormula, formulaVariables, parseSubstitution, SubstitutionError } from './unification.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {string[]} Clause */

/** Cómo se escribe la cláusula vacía, y otras formas de teclearla. */
export const EMPTY = '■';
const EMPTY_INPUTS = ['■', '□', '[]', '{}', '#'];

export class ClauseError extends Error {
	/** @param {'not-clause'} code */
	constructor(code) {
		super(code);
		this.code = code;
	}
}

/** @param {Formula} literal */
const literalText = (literal) => format(literal);

/** El literal contrario. @param {string} literal */
export const complement = (literal) => (literal.startsWith('¬') ? literal.slice(1) : `¬${literal}`);

/** @param {Iterable<string>} literals @returns {Clause} */
const normalize = (literals) => [...new Set(literals)].sort((a, b) => a.replace('¬', '').localeCompare(b.replace('¬', '')) || a.length - b.length);

/**
 * Lee una cláusula: ■ (o `[]`) o una disyunción de literales. Lanza FormulaError si la fórmula
 * no se lee y ClauseError si no es una disyunción de literales.
 * @param {string} text
 * @param {string} [convention]
 * @param {{ predicates?: boolean }} [options]
 * @returns {Clause}
 */
export function parseClause(text, convention = 'estricto', { predicates = false } = {}) {
	if (EMPTY_INPUTS.includes(text.replace(/\s+/g, ''))) return [];
	const parts = chain(parse(text, convention, { predicates }), 'or');
	if (!parts.every(isLiteral)) throw new ClauseError('not-clause');
	return normalize(parts.map(literalText));
}

/** Escribe una cláusula. @param {Clause} clause */
export const formatClause = (clause) => (clause.length === 0 ? EMPTY : clause.join(' ∨ '));

/** @param {Clause} a @param {Clause} b */
export const sameClause = (a, b) => a.length === b.length && a.every((literal, index) => literal === b[index]);

/** @param {string} literal */
const readLiteral = (literal) => parse(literal, 'estricto', { predicates: true });

/**
 * Aplica una sustitución a todos los literales de una cláusula.
 * @param {Clause} clause
 * @param {import('./unification.js').Substitution} substitution
 * @returns {Clause}
 */
export const substituteClause = (clause, substitution) =>
	substitution.size === 0 ? clause : normalize(clause.map((literal) => format(applyFormula(readLiteral(literal), substitution))));

/** Las variables de una cláusula con predicados. @param {Clause} clause */
const clauseVariables = (clause) => [...new Set(clause.flatMap((literal) => formulaVariables(readLiteral(literal))))];

/** @template T @param {T[]} items @returns {T[][]} */
const permutations = (items) =>
	items.length <= 1 ? [items] : items.flatMap((item, index) => permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));

/**
 * Si dos cláusulas son iguales salvo el nombre de las variables (con predicados).
 * @param {Clause} a
 * @param {Clause} b
 */
export function variantClause(a, b) {
	if (a.length !== b.length) return false;
	if (sameClause(a, b)) return true;
	const left = clauseVariables(a);
	const right = clauseVariables(b);
	if (left.length !== right.length || left.length === 0) return false;
	// La sustitución se aplica a la vez a todas las variables, así que también sirve para
	// intercambiarlas.
	return permutations(right).some((order) =>
		sameClause(substituteClause(a, new Map(left.map((name, index) => [name, /** @type {import('./formula.js').Term} */ ({ type: 'var', name: order[index] })]))), b),
	);
}

/** Si contiene un literal y su contrario. @param {Clause} clause */
export const isTautology = (clause) => clause.some((literal) => clause.includes(complement(literal)));

/**
 * Las resolventes de dos cláusulas: una por cada pareja de literales contrarios.
 * @param {Clause} a
 * @param {Clause} b
 * @returns {{ literal: string; resolvent: Clause }[]}
 */
export function resolvents(a, b) {
	return a
		.filter((literal) => b.includes(complement(literal)))
		.map((literal) => ({
			literal,
			resolvent: normalize([...a.filter((x) => x !== literal), ...b.filter((x) => x !== complement(literal))]),
		}));
}

/**
 * @typedef {{ troncal: string; lateral: string; resolvente: string; sustitucion?: string }} StepInput
 * Una fila escrita. La troncal solo cuenta en la primera: en las demás es la resolvente anterior.
 * La sustitución solo se usa con predicados; vacía, no cambia nada.
 */

/**
 * @typedef {{ ok: true }
 *   | { ok: false; row: number; field: 'troncal' | 'lateral' | 'sustitucion' | 'resolvente' | null; code: string; details?: Record<string, string> }} ResolutionCheck
 */

/**
 * Corrige una resolución lineal sobre el conjunto de cláusulas `set`. Devuelve el primer fallo.
 * Códigos:
 * - `empty`: no hay filas; `formula` / `not-clause`: algo escrito no es una cláusula;
 * - `start`: la primera troncal no está en el conjunto;
 * - `lateral`: la lateral no es del conjunto ni una troncal anterior;
 * - `substitution-syntax` / `-variable` / `-occurs` / `-repeated`: la sustitución no se lee o no
 *   cumple las reglas (`details.v`, `details.t`);
 * - `no-pair` (`no-unifier` con predicados): troncal y lateral, con la sustitución aplicada, no
 *   tienen literales contrarios;
 * - `resolvent`: la resolvente no sale de esas dos cláusulas (`details.expected`);
 * - `tautology`: la resolvente es una tautología (no lleva a ■);
 * - `repeated`: la resolvente repite una troncal anterior;
 * - `after-empty`: hay filas después de ■;
 * - `not-finished`: no se ha llegado a ■.
 * @param {Clause[]} set
 * @param {StepInput[]} rows
 * @param {{ convention?: string; predicates?: boolean }} [options]
 * @returns {ResolutionCheck}
 */
export function checkResolution(set, rows, { convention = 'estricto', predicates = false } = {}) {
	if (rows.length === 0) return { ok: false, row: 0, field: null, code: 'empty' };
	const same = predicates ? variantClause : sameClause;
	const inSet = (/** @type {Clause} */ clause) => set.some((other) => same(other, clause));
	/** @type {Clause[]} */
	const trunks = [];
	/** @type {Clause | null} */
	let previous = null;
	for (const [row, step] of rows.entries()) {
		if (previous && previous.length === 0) return { ok: false, row, field: null, code: 'after-empty' };
		/** @param {'troncal' | 'lateral' | 'resolvente'} field @returns {Clause | ResolutionCheck} */
		const read = (field) => {
			const text = step[field].trim();
			if (!text) return { ok: false, row, field, code: 'missing' };
			try {
				return parseClause(text, convention, { predicates });
			} catch (error) {
				if (error instanceof ClauseError) return { ok: false, row, field, code: 'not-clause' };
				return { ok: false, row, field, code: 'formula' };
			}
		};
		/** @type {Clause | ResolutionCheck} */
		const trunkRead = previous ?? read('troncal');
		if (!Array.isArray(trunkRead)) return trunkRead;
		const trunk = trunkRead;
		if (row === 0 && !inSet(trunk)) return { ok: false, row, field: 'troncal', code: 'start' };
		const lateral = read('lateral');
		if (!Array.isArray(lateral)) return lateral;
		if (!inSet(lateral) && !trunks.some((other) => same(other, lateral))) {
			return { ok: false, row, field: 'lateral', code: 'lateral' };
		}
		let substitution = new Map();
		if (predicates) {
			try {
				substitution = parseSubstitution(step.sustitucion ?? '');
			} catch (error) {
				if (!(error instanceof SubstitutionError)) throw error;
				return { ok: false, row, field: 'sustitucion', code: `substitution-${error.code}`, details: error.details };
			}
		}
		const options = resolvents(substituteClause(trunk, substitution), substituteClause(lateral, substitution));
		if (options.length === 0) return { ok: false, row, field: predicates ? 'sustitucion' : 'lateral', code: predicates ? 'no-unifier' : 'no-pair' };
		const resolvent = read('resolvente');
		if (!Array.isArray(resolvent)) return resolvent;
		if (!options.some((option) => same(option.resolvent, resolvent))) {
			return {
				ok: false, row, field: 'resolvente', code: 'resolvent',
				details: { expected: options.map((option) => formatClause(option.resolvent)).join(' / ') },
			};
		}
		if (isTautology(resolvent)) return { ok: false, row, field: 'resolvente', code: 'tautology' };
		trunks.push(trunk);
		if (trunks.some((other) => same(other, resolvent))) return { ok: false, row, field: 'resolvente', code: 'repeated' };
		previous = resolvent;
	}
	if (previous && previous.length > 0) return { ok: false, row: rows.length - 1, field: null, code: 'not-finished' };
	return { ok: true };
}

/**
 * Si de un conjunto de cláusulas se puede obtener ■ (resolución sin restricciones, hasta saturar).
 * Sirve para comprobar los ejercicios al compilar.
 * @param {Clause[]} set
 */
export function refutable(set) {
	/** @type {Clause[]} */
	const known = [];
	const add = (/** @type {Clause} */ clause) => {
		if (isTautology(clause) || known.some((other) => sameClause(other, clause))) return false;
		known.push(clause);
		return true;
	};
	set.forEach(add);
	for (let changed = true; changed; ) {
		changed = false;
		for (const a of [...known]) {
			for (const b of [...known]) {
				for (const { resolvent } of resolvents(a, b)) {
					if (resolvent.length === 0) return true;
					if (add(resolvent)) changed = true;
				}
			}
		}
	}
	return false;
}
