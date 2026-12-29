// @ts-check
// Figuras de los ejercicios (campo `figura` del enunciado y de las opciones de test):
//
//   figura: { arbol: { premisas: [P → Q, P], conclusion: Q } }             ← se resuelve solo
//   figura: { arbol: { formulas: [P ∨ Q], pasos: ['1: P | Q'], marcas: cerradas } }
//
// Las opciones, en `src/logic/tableau-view.js`.
import { drawTree } from '../logic/tableau-view.js';

/**
 * @param {any} figura
 * @param {{ lang: 'es' | 'en'; where: string }} options
 */
export default function draw(figura, { lang, where }) {
	if (!figura?.arbol) throw new Error(`${where}: la figura tiene que ser { arbol: … }.`);
	try {
		return drawTree(figura.arbol, lang);
	} catch (error) {
		throw new Error(`${where}: ${/** @type {Error} */ (error).message}`);
	}
}
