// @ts-check
// Dibujo de un árbol semántico en HTML: lo usan la teoría (`Arbol.astro`), las figuras de los
// ejercicios (`src/exercises/figures.js`) y el ejercicio de construirlo (`Tableau.astro`). Los estilos,
// en `src/styles/arbol.css`.
//
// Cada fórmula lleva su número y, a la derecha, de dónde sale: el número de otra o, en las iniciales,
// "premisa" o "conclusión negada". Al final de una rama: ✗ y las dos fórmulas que se contradicen, o ○
// si está abierta y completa. Una rama que se ha quedado a medias no lleva marca.

import { format, parse } from './formula.js';
import { branch, buildTree, contradiction, initialOf, nodeOf, pending, solve } from './tableau.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./tableau.js').Step} Step */
/** @typedef {import('./tableau.js').Tree} Tree */

/** Textos que necesita el dibujo. */
export const TREE_TEXTS = {
	es: { tree: 'Árbol semántico', premise: 'premisa', negated: 'conclusión negada', closed: 'Rama cerrada: {a} y {b} se contradicen', open: 'Rama abierta y completa', close: 'Cerrar esta rama', left: 'Rama {n}' },
	en: { tree: 'Semantic tableau', premise: 'premise', negated: 'negated conclusion', closed: 'Closed branch: {a} and {b} contradict each other', open: 'Open and complete branch', close: 'Close this branch', left: 'Branch {n}' },
};

const escape = (/** @type {string} */ text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * @param {Tree} tree
 * @param {{ lang: 'es' | 'en'; premises?: number | null; marks?: 'todas' | 'cerradas'; interactive?: boolean;
 *   selected?: number[]; error?: number | null; closing?: number | null }} options
 *   `premises`: cuántas de las iniciales son premisas (la siguiente es la conclusión negada), o null si
 *   no es un razonamiento. `marks`: con `cerradas` solo se marcan las cerradas. `interactive`: las
 *   fórmulas y el final de cada rama abierta son botones.
 * @returns {string}
 */
export function treeHtml(tree, { lang, premises = null, marks = 'todas', interactive = false, selected = [], error = null, closing = null }) {
	const t = TREE_TEXTS[lang];
	const inClosing = closing === null ? null : new Set(branch(tree, closing).map((node) => node.id));

	/** @param {number} id */
	const row = (id) => {
		const node = nodeOf(tree, id);
		const origin = node.source !== null ? String(node.source) : premises === null ? '' : id <= premises ? t.premise : t.negated;
		const formula = `<code>${escape(format(node.formula, 'estricto'))}</code>`;
		const states = [
			selected.includes(id) ? ' data-selected' : '',
			error === id ? ' data-error' : '',
			inClosing && !inClosing.has(id) ? ' data-outside' : '',
		].join('');
		const body = interactive
			? `<button type="button" data-node="${id}" aria-pressed="${selected.includes(id)}"${inClosing && !inClosing.has(id) ? ' disabled' : ''}>${formula}</button>`
			: formula;
		return `<li${states}><span class="logica-arbol-numero">${id}.</span> ${body}${origin ? ` <span class="logica-arbol-origen">${escape(origin)}</span>` : ''}</li>`;
	};

	/** @param {number} leaf */
	const end = (leaf) => {
		const pair = tree.closed.get(leaf);
		if (pair) {
			const label = t.closed.replace('{a}', String(pair[0])).replace('{b}', String(pair[1]));
			return `<p class="logica-arbol-fin logica-arbol-cerrada" aria-label="${label}" title="${label}">✗ <span>${pair[0]}, ${pair[1]}</span></p>`;
		}
		if (interactive) return `<p class="logica-arbol-fin"><button type="button" data-close="${leaf}"${closing === leaf ? ' aria-pressed="true"' : ''}>${t.close}</button></p>`;
		const nodes = branch(tree, leaf);
		return marks === 'todas' && !contradiction(nodes) && !pending(nodes, tree) ? `<p class="logica-arbol-fin logica-arbol-abierta" aria-label="${t.open}" title="${t.open}">○</p>` : '';
	};

	/** @param {number} first */
	const part = (first) => {
		const ids = [first];
		for (let node = nodeOf(tree, first); node.children.length === 1; node = nodeOf(tree, node.children[0])) ids.push(node.children[0]);
		const last = nodeOf(tree, /** @type {number} */ (ids.at(-1)));
		return `<div class="logica-arbol-rama"><ol>${ids.map(row).join('')}</ol>${
			last.children.length === 0 ? end(last.id) : `<div class="logica-arbol-hijas">${last.children.map(part).join('')}</div>`
		}</div>`;
	};

	return `<div class="logica-arbol not-content" role="group" aria-label="${t.tree}" tabindex="0">${part(1)}</div>`;
}

/**
 * Lee un paso escrito en una línea: `1: ¬P | Q` (regla de la fórmula 1, dividida en dos), `3: P, ¬Q`
 * (seguida) o `✗ 5: 2, 5` (se cierra la rama que acaba en 5 con la 2 y la 5). Las comas de dentro de un
 * predicado no separan.
 * @param {string} line
 * @param {boolean} predicates
 * @returns {Step}
 */
export function parseStep(line, predicates) {
	const [, close, number, rest] = /^(✗)?\s*(\d+)\s*:\s*(.+)$/.exec(line) ?? [];
	if (!rest) throw new Error(`Paso que no se entiende: "${line}".`);
	if (close) {
		const [a, b] = rest.split(',').map(Number);
		return { tipo: 'cierre', hoja: Number(number), con: [a, b] };
	}
	return {
		tipo: 'regla',
		de: Number(number),
		ramas: rest.split('|').map((side) => side.split(/,(?![^(]*\))/).map((text) => parse(text.trim(), 'estricto', { predicates }))),
	};
}

/**
 * Las fórmulas iniciales de un ejercicio o de una figura: un razonamiento (`premisas` y `conclusion`) o
 * unas `formulas` sueltas.
 * @param {{ premisas?: string[]; conclusion?: string; formulas?: string[]; predicados?: boolean }} data
 * @returns {{ initial: Formula[]; premises: number | null }}
 */
export function initialFrom({ premisas = [], conclusion, formulas, predicados = false }) {
	const read = (/** @type {string} */ text) => parse(text, 'estricto', { predicates: predicados });
	if (conclusion !== undefined) return { initial: initialOf(premisas.map(read), read(conclusion)), premises: premisas.length };
	return { initial: (formulas ?? []).map(read), premises: null };
}

/**
 * El dibujo de un árbol a partir de sus datos: sin `pasos`, se resuelve solo.
 * @param {any} data `premisas`, `conclusion`, `formulas`, `predicados`, `pasos` y `marcas` (`todas` o `cerradas`).
 * @param {'es' | 'en'} lang
 */
export function drawTree(data, lang) {
	const { initial, premises } = initialFrom(data);
	if (initial.length === 0) throw new Error('el árbol necesita `conclusion` o `formulas`.');
	const tree = data.pasos
		? buildTree(initial, data.pasos.map((/** @type {string} */ line) => parseStep(line, data.predicados ?? false)))
		: solve(initial);
	if (!tree) throw new Error('el árbol no termina: escribe los `pasos`.');
	return treeHtml(tree, { lang, premises, marks: data.marcas ?? 'todas' });
}

