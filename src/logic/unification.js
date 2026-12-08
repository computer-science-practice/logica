// @ts-check
// Sustituciones y unificación (tema 10).
//
// Una sustitución se escribe como en el temario, `{x/a, y/f(z)}` (las llaves son opcionales y la
// vacía es `{}` o nada), y se aplica a la vez a todas las variables: `{x/y, y/x}` intercambia `x` e
// `y`. Las reglas del temario se comprueban al leerla: a la izquierda de cada `/` va una variable,
// ninguna variable se cambia por un término que la contiene y ninguna aparece dos veces.
//
// El unificador que se da como solución es el del algoritmo del temario (el más general); se
// acepta cualquier unificador, y se avisa si no es el más general.

import { format, formatTerm, isVariableName, parse, sameFormula } from './formula.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./formula.js').Term} Term */
/** @typedef {Map<string, Term>} Substitution */

export class SubstitutionError extends Error {
	/**
	 * @param {'syntax' | 'variable' | 'occurs' | 'repeated'} code
	 * @param {Record<string, string>} [details]
	 */
	constructor(code, details = {}) {
		super(code);
		this.code = code;
		this.details = details;
	}
}

/** Las variables de un término. @param {Term} term @returns {string[]} */
export const termVariables = (term) =>
	term.type === 'var' ? [term.name] : term.type === 'fn' ? term.args.flatMap(termVariables) : [];

/** Parte un texto por las comas que no están dentro de paréntesis. @param {string} text */
function splitTop(text) {
	const parts = [];
	let depth = 0;
	let start = 0;
	for (let index = 0; index < text.length; index++) {
		if (text[index] === '(') depth++;
		else if (text[index] === ')') depth--;
		else if (text[index] === ',' && depth === 0) {
			parts.push(text.slice(start, index));
			start = index + 1;
		}
	}
	parts.push(text.slice(start));
	return parts;
}

/**
 * Lee una sustitución. Lanza SubstitutionError si no se lee o no cumple las reglas.
 * @param {string} text
 * @returns {Substitution}
 */
export function parseSubstitution(text) {
	let inner = text.trim();
	if (inner.startsWith('{') && inner.endsWith('}')) inner = inner.slice(1, -1).trim();
	else if (inner.startsWith('{') || inner.endsWith('}')) throw new SubstitutionError('syntax');
	/** @type {Substitution} */
	const substitution = new Map();
	if (inner === '' || inner === '∅') return substitution;
	for (const part of splitTop(inner)) {
		const pieces = part.split('/');
		if (pieces.length !== 2) throw new SubstitutionError('syntax');
		const variable = pieces[0].trim();
		const termText = pieces[1].trim();
		if (!/^[a-z]\w*$/.test(variable)) throw new SubstitutionError('syntax');
		if (!isVariableName(variable)) throw new SubstitutionError('variable', { v: variable });
		/** @type {Term} */
		let term;
		try {
			const atom = parse(`P(${termText})`, 'estricto', { predicates: true });
			if (atom.type !== 'pred' || atom.args.length !== 1) throw new SubstitutionError('syntax');
			term = atom.args[0];
		} catch {
			throw new SubstitutionError('syntax');
		}
		if (substitution.has(variable)) throw new SubstitutionError('repeated', { v: variable });
		if (termVariables(term).includes(variable) && !(term.type === 'var' && term.name === variable)) {
			throw new SubstitutionError('occurs', { v: variable, t: formatTerm(term) });
		}
		// `x/x` no cambia nada: se ignora.
		if (!(term.type === 'var' && term.name === variable)) substitution.set(variable, term);
	}
	return substitution;
}

/** Escribe una sustitución: `{x/a, y/f(z)}`. @param {Substitution} substitution */
export const formatSubstitution = (substitution) =>
	`{${[...substitution].map(([variable, term]) => `${variable}/${formatTerm(term)}`).join(', ')}}`;

/** @param {Term} term @param {Substitution} substitution @returns {Term} */
export function applyTerm(term, substitution) {
	if (term.type === 'var') return substitution.get(term.name) ?? term;
	if (term.type === 'fn') return { ...term, args: term.args.map((arg) => applyTerm(arg, substitution)) };
	return term;
}

/**
 * Aplica una sustitución a una fórmula sin cuantificadores (un literal o una cláusula).
 * @param {Formula} formula
 * @param {Substitution} substitution
 * @returns {Formula}
 */
export function applyFormula(formula, substitution) {
	switch (formula.type) {
		case 'atom':
			return formula;
		case 'pred':
			return { ...formula, args: formula.args.map((arg) => applyTerm(arg, substitution)) };
		case 'not':
			return { type: 'not', arg: applyFormula(formula.arg, substitution) };
		case 'forall':
		case 'exists':
			return { ...formula, body: applyFormula(formula.body, substitution) };
		default:
			return { ...formula, left: applyFormula(formula.left, substitution), right: applyFormula(formula.right, substitution) };
	}
}

/** @param {Term} a @param {Term} b @returns {boolean} */
const sameTerm = (a, b) =>
	a.type === b.type && a.name === b.name && (a.type !== 'fn' || (b.type === 'fn' && a.args.length === b.args.length && a.args.every((arg, index) => sameTerm(arg, b.args[index]))));

/**
 * Algoritmo de unificación del temario sobre dos fórmulas atómicas (o dos literales del mismo
 * signo). Devuelve el unificador más general o null si no son unificables.
 * @param {Formula} a
 * @param {Formula} b
 * @returns {Substitution | null}
 */
export function unify(a, b) {
	if (a.type === 'not' && b.type === 'not') return unify(a.arg, b.arg);
	if (a.type !== 'pred' || b.type !== 'pred' || a.name !== b.name || a.args.length !== b.args.length) return null;
	/** @type {Substitution} */
	let substitution = new Map();
	/** @type {[Term, Term][]} */
	let pending = a.args.map((arg, index) => [arg, b.args[index]]);
	while (pending.length > 0) {
		const [first, ...rest] = pending;
		const [s, t] = first.map((term) => applyTerm(term, substitution));
		if (sameTerm(s, t)) {
			pending = rest;
			continue;
		}
		if (s.type === 'var' || t.type === 'var') {
			const [variable, term] = s.type === 'var' ? [s, t] : [/** @type {Term & { type: 'var' }} */ (t), s];
			if (termVariables(term).includes(variable.name)) return null;
			const step = new Map([[variable.name, term]]);
			substitution = new Map([...[...substitution].map(([name, value]) => /** @type {[string, Term]} */ ([name, applyTerm(value, step)])), [variable.name, term]]);
			pending = rest;
			continue;
		}
		if (s.type === 'fn' && t.type === 'fn' && s.name === t.name && s.args.length === t.args.length) {
			pending = [...s.args.map((arg, index) => /** @type {[Term, Term]} */ ([arg, t.args[index]])), ...rest];
			continue;
		}
		return null;
	}
	return substitution;
}

/** Las variables de una fórmula sin cuantificadores, en orden de aparición. @param {Formula} formula @returns {string[]} */
export function formulaVariables(formula) {
	switch (formula.type) {
		case 'atom':
			return [];
		case 'pred':
			return [...new Set(formula.args.flatMap(termVariables))];
		case 'not':
			return formulaVariables(formula.arg);
		case 'forall':
		case 'exists':
			return formulaVariables(formula.body);
		default:
			return [...new Set([...formulaVariables(formula.left), ...formulaVariables(formula.right)])];
	}
}

/**
 * Si `a` se obtiene de `b` cambiando el nombre de las variables (una por una, sin juntar dos).
 * @param {Formula} a
 * @param {Formula} b
 */
export function isVariant(a, b) {
	const left = formulaVariables(a);
	const right = formulaVariables(b);
	if (left.length !== right.length) return false;
	const renaming = new Map(left.map((name, index) => [name, /** @type {Term} */ ({ type: 'var', name: right[index] })]));
	return sameFormula(applyFormula(a, renaming), b);
}

/**
 * @typedef {{ result: 'correct'; general: boolean; formula: string; mgu: string }
 *   | { result: 'correct-not-unifiable' }
 *   | { result: 'not-unifier'; a: string; b: string }
 *   | { result: 'unifiable' }
 *   | { result: 'substitution'; code: string; details: Record<string, string> }} UnificationCheck
 */

/**
 * Corrige un ejercicio de unificación. `answer` es el texto de la sustitución, o null si se
 * responde que no son unificables.
 * @param {string} first
 * @param {string} second
 * @param {string | null} answer
 * @returns {UnificationCheck}
 */
export function checkUnification(first, second, answer) {
	const a = parse(first, 'estricto', { predicates: true });
	const b = parse(second, 'estricto', { predicates: true });
	const mgu = unify(a, b);
	if (answer === null) return mgu ? { result: 'unifiable' } : { result: 'correct-not-unifiable' };
	/** @type {Substitution} */
	let substitution;
	try {
		substitution = parseSubstitution(answer);
	} catch (error) {
		if (error instanceof SubstitutionError) return { result: 'substitution', code: error.code, details: error.details };
		throw error;
	}
	const left = applyFormula(a, substitution);
	const right = applyFormula(b, substitution);
	if (!sameFormula(left, right)) return { result: 'not-unifier', a: format(left), b: format(right) };
	const general = mgu !== null && isVariant(left, applyFormula(a, mgu));
	return { result: 'correct', general, formula: format(left), mgu: mgu ? formatSubstitution(mgu) : '' };
}
