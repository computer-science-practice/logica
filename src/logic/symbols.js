// @ts-check
/**
 * Símbolos de un razonamiento para los botones de los ejercicios (átomos; o predicados, variables y
 * constantes) y la siguiente letra libre de cada clase, para el botón «Añadir».
 *
 * Las letras siguen el temario: átomos y predicados en mayúscula; variables de la `u` a la `z`
 * (las libres y arbitrarias para introducir el ∀, como la `u` y la `w` de la UOC) y constantes de
 * la `a` a la `t`.
 */
import { signatureOf } from './models.js';
import { symbolsOf } from './skolem.js';

/** @typedef {import('./formula.js').Formula} Formula */

/** Orden en que se ofrecen las letras nuevas de cada clase. */
const LETTERS = {
	atom: [...'PQRSTUVWXYZABCDEFGHIJKLMNO'],
	variable: [...'uvwxyz'],
	constant: [...'abcdefghijklmnopqrst'],
};

/**
 * Símbolos de unas fórmulas, ordenados.
 * @param {Formula[]} formulas
 */
export function argumentSymbols(formulas) {
	const signature = signatureOf(...formulas);
	const variables = new Set();
	const constants = new Set(signature.consts);
	/** @param {Formula} node */
	const quantified = (node) => {
		if (node.type === 'forall' || node.type === 'exists') {
			variables.add(node.variable);
			quantified(node.body);
		} else if (node.type === 'not') quantified(node.arg);
		else if (node.type !== 'atom' && node.type !== 'pred') {
			quantified(node.left);
			quantified(node.right);
		}
	};
	for (const formula of formulas) {
		const { vars, consts } = symbolsOf(formula);
		vars.forEach((name) => variables.add(name));
		consts.forEach((name) => constants.add(name));
		quantified(formula);
	}
	return {
		atoms: signature.atoms,
		predicates: Object.keys(signature.preds).sort(),
		variables: [...variables].sort(),
		constants: [...constants].sort(),
	};
}

/**
 * Siguiente letra libre de una clase: la primera de su lista que no se usa; si se han usado todas,
 * la primera con un número (`u1`, `a1`…).
 * @param {'atom' | 'variable' | 'constant'} kind
 * @param {Iterable<string>} used Símbolos que ya hay (de cualquier clase).
 */
export function nextSymbol(kind, used) {
	const taken = new Set(used);
	const free = LETTERS[kind].find((letter) => !taken.has(letter));
	if (free) return free;
	for (let n = 1; ; n++) {
		const candidate = `${LETTERS[kind][0]}${n}`;
		if (!taken.has(candidate)) return candidate;
	}
}
