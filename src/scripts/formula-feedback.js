// @ts-check
// Qué ve el alumno mientras escribe una fórmula: cómo se lee o qué falla. Es puro (sin
// navegador) para poder probarlo; el editor de fórmulas lo usa con los textos traducidos.

import { format, FormulaError, parse, QUANTIFIERS, SYMBOLS } from '../logic/formula.js';

/**
 * Textos traducidos que necesita el editor. Las variables van entre llaves: `{a}`.
 * @typedef {Record<string, string>} Messages
 */

/**
 * @typedef {{ ok: true; formula: import('../logic/formula.js').Formula; reading: string }
 *   | { ok: false; empty: boolean; message: string; position: number; length: number }} Feedback
 */

/**
 * @param {string} template
 * @param {Record<string, string>} values
 */
function fill(template, values) {
	return template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? `{${key}}`);
}

/** @param {string} op */
const symbolOf = (op) =>
	SYMBOLS[/** @type {keyof typeof SYMBOLS} */ (op)]?.[0] ?? QUANTIFIERS[/** @type {keyof typeof QUANTIFIERS} */ (op)]?.[0] ?? op;

/** Todos los símbolos, los largos primero (para no partir `<->` ni `forall`). */
const ALL_SYMBOLS = [...Object.values(SYMBOLS).flat(), ...Object.values(QUANTIFIERS).flat()].sort((a, b) => b.length - a.length);

/**
 * Lee el texto con el convenio dado y explica el resultado.
 * - Si se puede leer: la fórmula y cómo se lee, con los paréntesis que comparten todos los
 *   convenios (así se ve qué ha entendido el corrector).
 * - Si no: el mensaje y la parte del texto donde está el problema.
 * @param {string} text
 * @param {string} convention
 * @param {Messages} messages
 * @param {{ predicates?: boolean }} [options] `predicates`: lógica de predicados.
 * @returns {Feedback}
 */
export function formulaFeedback(text, convention, messages, options = {}) {
	try {
		const formula = parse(text, convention, options);
		return { ok: true, formula, reading: format(formula, 'estricto') };
	} catch (error) {
		if (!(error instanceof FormulaError)) throw error;
		const details = /** @type {Record<string, any>} */ (error.details);
		const values = {
			character: details.character ?? '',
			token: details.token ? symbolOf(details.token) : '',
			a: details.ops ? symbolOf(details.ops[0]) : '',
			b: details.ops ? symbolOf(details.ops[1]) : '',
			op: details.op ? symbolOf(details.op) : '',
		};
		const template = messages[`logica.formula.error.${error.code}`] ?? error.message;
		return {
			ok: false,
			empty: error.code === 'empty',
			message: fill(template, values),
			position: error.position,
			length: tokenLength(text, error.position),
		};
	}
}

/**
 * Longitud del símbolo que empieza en `position`, para resaltarlo entero (`->` son dos caracteres).
 * @param {string} text
 * @param {number} position
 */
function tokenLength(text, position) {
	if (position >= text.length) return 0;
	const symbol = ALL_SYMBOLS.find((s) => text.startsWith(s, position));
	if (symbol) return symbol.length;
	const atom = /^[A-Za-z][0-9]*/.exec(text.slice(position));
	return atom ? atom[0].length : 1;
}

/**
 * Inserta texto en la posición del cursor (o en lugar de la selección) y devuelve el texto
 * nuevo y dónde queda el cursor.
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @param {string} insert
 */
export function insertAt(text, start, end, insert) {
	const before = text.slice(0, start);
	const after = text.slice(end);
	// Espacios alrededor de las conectivas binarias para que se lea mejor.
	const binary = ['∧', '∨', '→', '↔'].includes(insert);
	if (insert === ',') {
		const piece = after.startsWith(' ') ? ',' : ', ';
		return { text: before + piece + after, cursor: before.length + piece.length };
	}
	// Un cuantificador va pegado a su variable, pero separado de lo que le precede.
	if (insert === '∀' || insert === '∃') {
		const space = before && !/[\s(¬∀∃]$/.test(before) ? ' ' : '';
		const piece = `${space}${insert}`;
		return { text: before + piece + after, cursor: before.length + piece.length };
	}
	const left = binary && before && !before.endsWith(' ') ? ' ' : '';
	const right = binary && !after.startsWith(' ') ? ' ' : '';
	const piece = `${left}${insert}${right}`;
	return { text: before + piece + after, cursor: before.length + piece.length };
}

/**
 * Borra hacia atrás: la selección, si la hay, o la última pieza antes del cursor (un átomo
 * como `P1`, un símbolo como `∧` o `->`, o un carácter), junto con los espacios que la rodean.
 * Así el botón «Borrar» nunca deja medio símbolo.
 * @param {string} text
 * @param {number} start
 * @param {number} end
 */
export function deleteBefore(text, start, end) {
	if (start !== end) return { text: text.slice(0, start) + text.slice(end), cursor: start };
	const after = text.slice(end);
	let before = text.slice(0, start).replace(/\s+$/, '');
	if (!before) return { text: after, cursor: 0 };
	const symbol = ALL_SYMBOLS.find((s) => before.endsWith(s));
	const atom = /[A-Za-z][0-9]*$/.exec(before);
	const length = symbol ? symbol.length : atom ? atom[0].length : 1;
	before = before.slice(0, before.length - length).replace(/\s+$/, '');
	return { text: before + after, cursor: before.length };
}

/**
 * Borra un carácter: la selección, si la hay, o el carácter justo antes del cursor. Los espacios que
 * lo rodean (los que se ponen solos alrededor de las conectivas) se van con él, para no tener que
 * pulsar más veces sin que se vea ningún cambio.
 * @param {string} text
 * @param {number} start
 * @param {number} end
 */
export function deleteCharBefore(text, start, end) {
	if (start !== end) return { text: text.slice(0, start) + text.slice(end), cursor: start };
	const after = text.slice(end);
	const chars = Array.from(text.slice(0, start).replace(/\s+$/, ''));
	chars.pop();
	const before = chars.join('').replace(/\s+$/, '');
	return { text: before + after, cursor: before.length };
}
