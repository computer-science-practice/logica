// @ts-check
// Intérprete de fórmulas: lee texto con la notación habitual en España (¬ ∧ ∨ → ↔) o con
// teclado normal (~ & | -> <->) y lo escribe de vuelta. La lectura depende del convenio de
// prioridad elegido (ver conventions.js).
//
// Con la opción `predicates` lee también la lógica de predicados: predicados con argumentos
// (`P(x, a)`), funciones (`f(x)`) y cuantificadores (`∀x`, `∃x`; con teclado, `forall x` y
// `exists x`). Los cuantificadores, como la negación, afectan solo a lo que va justo detrás.
// Las constantes son minúsculas del principio del alfabeto (a…t) y las variables, del final
// (u…z), con números detrás si hacen falta.

import { getConvention, levelOf } from './conventions.js';

/** @typedef {import('./conventions.js').BinaryOperator} BinaryOperator */
/** @typedef {import('./conventions.js').Convention} Convention */

/**
 * @typedef {{ type: 'var'; name: string }
 *   | { type: 'const'; name: string }
 *   | { type: 'fn'; name: string; args: Term[] }} Term
 */

/**
 * @typedef {{ type: 'atom'; name: string }
 *   | { type: 'pred'; name: string; args: Term[] }
 *   | { type: 'not'; arg: Formula }
 *   | { type: 'forall' | 'exists'; variable: string; body: Formula }
 *   | { type: BinaryOperator; left: Formula; right: Formula }} Formula
 */

/** Si un nombre en minúscula es una variable (u…z) o una constante (a…t). */
export const isVariableName = (/** @type {string} */ name) => /^[u-z]/.test(name);

/**
 * Error de lectura. `code` identifica el problema para mostrarlo traducido; `position` es el
 * índice del carácter donde se detecta.
 */
export class FormulaError extends Error {
	/**
	 * @param {'empty' | 'invalid-character' | 'unexpected-token' | 'unexpected-end'
	 *   | 'unclosed-paren' | 'ambiguous-mix' | 'ambiguous-chain' | 'expected-variable'
	 *   | 'predicates-off'} code
	 * @param {number} position
	 * @param {string} message
	 * @param {Record<string, unknown>} [details]
	 */
	constructor(code, position, message, details = {}) {
		super(message);
		this.name = 'FormulaError';
		this.code = code;
		this.position = position;
		this.details = details;
	}
}

/** Símbolos aceptados para cada conectiva. El primero es el que se usa al escribir. */
export const SYMBOLS = /** @type {const} */ ({
	not: ['¬', '~', '!'],
	and: ['∧', '&', '^'],
	or: ['∨', '|'],
	imp: ['→', '->', '=>'],
	iff: ['↔', '<->', '<=>'],
});

/** Cuantificadores: símbolo y palabra para el teclado normal. */
export const QUANTIFIERS = /** @type {const} */ ({ forall: ['∀', 'forall'], exists: ['∃', 'exists'] });

/** Símbolos para escribir con teclado normal. */
const ASCII = { not: '~', and: '&', or: '|', imp: '->', iff: '<->', forall: 'forall ', exists: 'exists ' };

const BINARY = /** @type {BinaryOperator[]} */ (['and', 'or', 'imp', 'iff']);

/** Símbolo → conectiva, con los símbolos largos primero para que `<->` no se lea como `<`. */
const SYMBOL_TABLE = Object.entries(SYMBOLS)
	.flatMap(([op, symbols]) => symbols.map((symbol) => ({ op, symbol })))
	.sort((a, b) => b.symbol.length - a.symbol.length);

const ATOM = /[A-Za-z][0-9]*/y;
const QUANTIFIER_TABLE = Object.entries(QUANTIFIERS).flatMap(([q, symbols]) => symbols.map((symbol) => ({ q, symbol })));

/**
 * @typedef {{ kind: 'op'; op: string; position: number }
 *   | { kind: 'atom'; name: string; position: number }
 *   | { kind: 'quantifier'; q: 'forall' | 'exists'; position: number }
 *   | { kind: '(' | ')' | ','; position: number }} Token
 */

/**
 * @param {string} text
 * @param {boolean} predicates
 * @returns {Token[]}
 */
function tokenize(text, predicates) {
	/** @type {Token[]} */
	const tokens = [];
	let i = 0;
	while (i < text.length) {
		const char = text[i];
		if (/\s/.test(char)) {
			i++;
			continue;
		}
		if (char === '(' || char === ')' || (predicates && char === ',')) {
			tokens.push({ kind: char, position: i });
			i++;
			continue;
		}
		const quantifier = QUANTIFIER_TABLE.find(
			({ symbol }) => text.startsWith(symbol, i) && (symbol.length === 1 || !/[A-Za-z0-9]/.test(text[i + symbol.length] ?? '')),
		);
		if (quantifier) {
			if (!predicates) {
				throw new FormulaError('predicates-off', i, 'Los cuantificadores son de la lógica de predicados.');
			}
			tokens.push({ kind: 'quantifier', q: /** @type {'forall' | 'exists'} */ (quantifier.q), position: i });
			i += quantifier.symbol.length;
			continue;
		}
		const match = SYMBOL_TABLE.find(({ symbol }) => text.startsWith(symbol, i));
		if (match) {
			tokens.push({ kind: 'op', op: match.op, position: i });
			i += match.symbol.length;
			continue;
		}
		ATOM.lastIndex = i;
		const atom = ATOM.exec(text);
		if (atom) {
			tokens.push({ kind: 'atom', name: atom[0], position: i });
			i += atom[0].length;
			continue;
		}
		throw new FormulaError('invalid-character', i, `Carácter no válido: "${char}".`, { character: char });
	}
	return tokens;
}

/**
 * Lee una fórmula con el convenio indicado.
 * @param {string} text
 * @param {string} [conventionId] Convenio de prioridad; por defecto, el estricto.
 * @param {{ predicates?: boolean }} [options] `predicates`: lógica de predicados.
 * @returns {Formula}
 * @throws {FormulaError}
 */
export function parse(text, conventionId, { predicates = false } = {}) {
	const convention = getConvention(conventionId);
	const tokens = tokenize(text, predicates);
	if (tokens.length === 0) throw new FormulaError('empty', 0, 'La fórmula está vacía.');

	let index = 0;
	const peek = () => tokens[index];
	const end = () => text.length;

	/** @param {number} levelIndex @returns {Formula} */
	function parseLevel(levelIndex) {
		if (levelIndex === convention.levels.length) return parseUnary();
		const level = convention.levels[levelIndex];

		let left = parseLevel(levelIndex + 1);
		/** @type {BinaryOperator | null} */
		let previous = null;

		for (;;) {
			const token = peek();
			if (token?.kind !== 'op' || !level.ops.includes(/** @type {BinaryOperator} */ (token.op))) {
				return left;
			}
			const op = /** @type {BinaryOperator} */ (token.op);
			if (previous && previous !== op && !level.mix) {
				throw new FormulaError(
					'ambiguous-mix',
					token.position,
					'Mezclar estas conectivas sin paréntesis se lee distinto según el convenio: añade paréntesis.',
					{ ops: [previous, op] },
				);
			}
			if (previous === op && level.assoc === 'none') {
				throw new FormulaError(
					'ambiguous-chain',
					token.position,
					'Encadenar esta conectiva sin paréntesis se lee distinto según el convenio: añade paréntesis.',
					{ op },
				);
			}
			index++;
			if (level.assoc === 'right' && !level.mix) {
				return { type: op, left, right: parseLevel(levelIndex) };
			}
			left = { type: op, left, right: parseLevel(levelIndex + 1) };
			previous = op;
		}
	}

	/** @returns {Formula} */
	function parseUnary() {
		const token = peek();
		if (!token) throw new FormulaError('unexpected-end', end(), 'La fórmula está incompleta.');
		if (token.kind === 'op' && token.op === 'not') {
			index++;
			return { type: 'not', arg: parseUnary() };
		}
		if (token.kind === 'quantifier') {
			index++;
			const variable = peek();
			if (variable?.kind !== 'atom' || !/^[a-z]/.test(variable.name) || !isVariableName(variable.name)) {
				throw new FormulaError('expected-variable', variable?.position ?? end(), 'Detrás del cuantificador va una variable (u…z).');
			}
			index++;
			return { type: token.q, variable: variable.name, body: parseUnary() };
		}
		if (token.kind === 'atom') {
			if (!predicates) {
				index++;
				return { type: 'atom', name: token.name };
			}
			if (!/^[A-Z]/.test(token.name)) throw unexpected(token);
			index++;
			if (peek()?.kind !== '(') return { type: 'atom', name: token.name };
			return { type: 'pred', name: token.name, args: parseArguments() };
		}
		if (token.kind === '(') {
			index++;
			const inner = parseLevel(0);
			const close = peek();
			if (close?.kind !== ')') {
				throw new FormulaError('unclosed-paren', token.position, 'Falta cerrar un paréntesis.');
			}
			index++;
			return inner;
		}
		throw unexpected(token);
	}

	/** Argumentos entre paréntesis: `(t1, t2, …)`. @returns {Term[]} */
	function parseArguments() {
		const open = /** @type {Token} */ (peek());
		index++;
		const args = [parseTerm()];
		for (;;) {
			const token = peek();
			if (token?.kind === ',') {
				index++;
				args.push(parseTerm());
				continue;
			}
			if (token?.kind === ')') {
				index++;
				return args;
			}
			if (!token) throw new FormulaError('unclosed-paren', open.position, 'Falta cerrar un paréntesis.');
			throw unexpected(token);
		}
	}

	/** @returns {Term} */
	function parseTerm() {
		const token = peek();
		if (!token) throw new FormulaError('unexpected-end', end(), 'La fórmula está incompleta.');
		if (token.kind !== 'atom' || !/^[a-z]/.test(token.name)) throw unexpected(token);
		index++;
		if (peek()?.kind === '(') return { type: 'fn', name: token.name, args: parseArguments() };
		return { type: isVariableName(token.name) ? 'var' : 'const', name: token.name };
	}

	/** @param {Token} token */
	function unexpected(token) {
		return new FormulaError('unexpected-token', token.position, 'Aquí no se esperaba este símbolo.', {
			token:
				token.kind === 'atom' ? token.name : token.kind === 'op' ? token.op : token.kind === 'quantifier' ? token.q : token.kind,
		});
	}

	const formula = parseLevel(0);
	const rest = peek();
	if (rest) throw unexpected(rest);
	return formula;
}

/**
 * Escribe una fórmula con los paréntesis justos para el convenio indicado.
 * @param {Formula} formula
 * @param {string} [conventionId]
 * @param {{ ascii?: boolean }} [options] `ascii`: símbolos de teclado normal.
 * @returns {string}
 */
export function format(formula, conventionId, { ascii = false } = {}) {
	const convention = getConvention(conventionId);
	/** @param {keyof typeof SYMBOLS | keyof typeof QUANTIFIERS} op */
	const symbol = (op) => (ascii ? ASCII[op] : op in QUANTIFIERS ? QUANTIFIERS[/** @type {keyof typeof QUANTIFIERS} */ (op)][0] : SYMBOLS[/** @type {keyof typeof SYMBOLS} */ (op)][0]);

	/** @param {Formula} node @returns {string} */
	function write(node) {
		if (node.type === 'atom') return node.name;
		if (node.type === 'pred') return `${node.name}(${node.args.map(formatTerm).join(', ')})`;
		if (node.type === 'not') {
			const inner = write(node.arg);
			return symbol('not') + (isBinary(node.arg) ? `(${inner})` : inner);
		}
		if (node.type === 'forall' || node.type === 'exists') {
			const inner = write(node.body);
			return `${symbol(node.type)}${node.variable} ${isBinary(node.body) ? `(${inner})` : inner}`;
		}
		const left = wrap(node.left, node.type, 'left');
		const right = wrap(node.right, node.type, 'right');
		return `${left} ${symbol(node.type)} ${right}`;
	}

	/** @param {Formula} child @param {BinaryOperator} parent @param {'left' | 'right'} side */
	function wrap(child, parent, side) {
		const text = write(child);
		return needsParens(child, parent, side, convention) ? `(${text})` : text;
	}

	return write(formula);
}

/**
 * Escribe un término: `a`, `x`, `f(x, a)`.
 * @param {Term} term
 * @returns {string}
 */
export function formatTerm(term) {
	return term.type === 'fn' ? `${term.name}(${term.args.map(formatTerm).join(', ')})` : term.name;
}

/** @param {Formula} node @returns {node is Extract<Formula, { left: Formula }>} */
export function isBinary(node) {
	return BINARY.includes(/** @type {BinaryOperator} */ (node.type));
}

/**
 * @param {Formula} child
 * @param {BinaryOperator} parent
 * @param {'left' | 'right'} side
 * @param {Convention} convention
 */
function needsParens(child, parent, side, convention) {
	if (!isBinary(child)) return false;
	const childLevel = levelOf(convention, child.type);
	const parentLevel = levelOf(convention, parent);
	if (childLevel !== parentLevel) return childLevel < parentLevel;
	const level = convention.levels[childLevel];
	if (child.type !== parent && !level.mix) return true;
	if (level.assoc === 'left') return side === 'right';
	if (level.assoc === 'right') return side === 'left';
	return true;
}

/**
 * Si dos fórmulas son idénticas (misma estructura), no solo equivalentes.
 * @param {Formula} a
 * @param {Formula} b
 * @returns {boolean}
 */
export function sameFormula(a, b) {
	if (a.type !== b.type) return false;
	if (a.type === 'atom') return a.name === /** @type {typeof a} */ (b).name;
	if (a.type === 'pred') {
		const other = /** @type {typeof a} */ (b);
		return a.name === other.name && sameTerms(a.args, other.args);
	}
	if (a.type === 'not') return sameFormula(a.arg, /** @type {typeof a} */ (b).arg);
	if (a.type === 'forall' || a.type === 'exists') {
		const other = /** @type {typeof a} */ (b);
		return a.variable === other.variable && sameFormula(a.body, other.body);
	}
	const other = /** @type {typeof a} */ (b);
	return sameFormula(a.left, other.left) && sameFormula(a.right, other.right);
}

/**
 * Si dos términos son idénticos.
 * @param {Term} a
 * @param {Term} b
 * @returns {boolean}
 */
export function sameTerm(a, b) {
	if (a.type !== b.type || a.name !== b.name) return false;
	return a.type !== 'fn' || sameTerms(a.args, /** @type {typeof a} */ (b).args);
}

/** @param {Term[]} a @param {Term[]} b */
function sameTerms(a, b) {
	return a.length === b.length && a.every((term, index) => sameTerm(term, b[index]));
}
