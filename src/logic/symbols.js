// @ts-check
/**
 * Símbolos de un razonamiento para los botones de los ejercicios (átomos; o predicados, variables y
 * constantes) y las letras que se pueden añadir con el botón «Añadir».
 *
 * Las letras siguen la convención del temario: átomos y predicados en mayúscula; variables de la
 * `u` a la `z` (`u`, `v`, `w` libres y arbitrarias, las que deja E∀ y pide I∀; `x`, `y`, `z` ligadas
 * a un cuantificador) y constantes de la `a` a la `t` (una nueva para E∃).
 */
import { signatureOf } from './models.js';
import { symbolsOf } from './skolem.js';

/** @typedef {import('./formula.js').Formula} Formula */

/**
 * Letras que ofrece «Añadir», agrupadas por su papel. `row` es la fila de botones a la que van.
 * @type {Record<'propositional' | 'predicates', { group: string, row: 'atom' | 'variable' | 'constant', letters: string[] }[]>}
 */
export const ADD_GROUPS = {
	propositional: [{ group: 'atom', row: 'atom', letters: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'] }],
	predicates: [
		{ group: 'free', row: 'variable', letters: [...'uvw'] },
		{ group: 'bound', row: 'variable', letters: [...'xyz'] },
		{ group: 'constant', row: 'constant', letters: [...'abcdefghijklmnopqrst'] },
	],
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
