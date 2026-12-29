// @ts-check
// Árboles semánticos (tema 12): las reglas, el árbol que construye el alumno y su corrección.
//
// Un árbol empieza con unas fórmulas en una sola rama y crece por pasos. Hay dos clases de paso:
//
// - aplicar la regla de una fórmula: lo que sale se añade al final de **todas** las ramas abiertas
//   que pasan por ella, seguido (una rama) o dividido (dos ramas);
// - cerrar una rama, señalando dos fórmulas suyas que se contradicen.
//
// El árbol se guarda como la lista de pasos, y se reconstruye con ella: así "deshacer" es quitar el
// último. Cada nodo tiene un número, en el orden en que aparece. Las dobles negaciones no cuentan
// al comparar: de `¬P → Q` vale escribir `¬¬P | Q` o `P | Q`.
//
// Con predicados, las reglas de los cuantificadores cambian la variable por una constante: una
// cualquiera (`∀`) o una nueva en la rama (`∃`). El universal se puede usar varias veces.

import { format, sameFormula } from './formula.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./formula.js').Term} Term */

/**
 * @typedef {{ tipo: 'regla'; de: number; ramas: Formula[][] }
 *   | { tipo: 'cierre'; hoja: number; con: [number, number] }} Step
 */

/**
 * @typedef {{ id: number; formula: Formula; parent: number | null; children: number[]; source: number | null }} Node
 * `source`: el número de la fórmula de la que sale; null en las iniciales.
 */

/** @typedef {{ nodes: Node[]; closed: Map<number, [number, number]>; steps: Step[] }} Tree */

/** @param {Formula} arg @returns {Formula} */
export const negate = (arg) => ({ type: 'not', arg });

/** Quita las dobles negaciones, también por dentro. @param {Formula} f @returns {Formula} */
export function simplify(f) {
	switch (f.type) {
		case 'atom':
		case 'pred':
			return f;
		case 'not':
			return f.arg.type === 'not' ? simplify(f.arg.arg) : { type: 'not', arg: simplify(f.arg) };
		case 'forall':
		case 'exists':
			return { ...f, body: simplify(f.body) };
		default:
			return { ...f, left: simplify(f.left), right: simplify(f.right) };
	}
}

/** Si dos fórmulas son la misma, sin contar dobles negaciones. @param {Formula} a @param {Formula} b */
export const alike = (a, b) => sameFormula(simplify(a), simplify(b));

/** Si una fórmula es la negación de la otra. @param {Formula} a @param {Formula} b */
export const contradictory = (a, b) => alike(negate(a), b);

/** @param {Term} term @param {(name: string) => void} visit */
function eachConstant(term, visit) {
	if (term.type === 'const') visit(term.name);
	else if (term.type === 'fn') term.args.forEach((arg) => eachConstant(arg, visit));
}

/** Las constantes de unas fórmulas, sin repetir. @param {Iterable<Formula>} formulas @returns {string[]} */
export function constantsOf(formulas) {
	/** @type {Set<string>} */
	const found = new Set();
	/** @param {Formula} f */
	const walk = (f) => {
		if (f.type === 'pred') f.args.forEach((arg) => eachConstant(arg, (name) => found.add(name)));
		else if (f.type === 'not') walk(f.arg);
		else if (f.type === 'forall' || f.type === 'exists') walk(f.body);
		else if (f.type !== 'atom') {
			walk(f.left);
			walk(f.right);
		}
	};
	for (const formula of formulas) walk(formula);
	return [...found].sort();
}

/**
 * Cambia una variable por una constante, donde esté libre.
 * @param {Formula} f
 * @param {string} variable
 * @param {string} constant
 * @returns {Formula}
 */
export function instantiate(f, variable, constant) {
	/** @param {Term} term @returns {Term} */
	const inTerm = (term) =>
		term.type === 'var' && term.name === variable
			? { type: 'const', name: constant }
			: term.type === 'fn'
				? { ...term, args: term.args.map(inTerm) }
				: term;
	switch (f.type) {
		case 'atom':
			return f;
		case 'pred':
			return { ...f, args: f.args.map(inTerm) };
		case 'not':
			return { type: 'not', arg: instantiate(f.arg, variable, constant) };
		case 'forall':
		case 'exists':
			return f.variable === variable ? f : { ...f, body: instantiate(f.body, variable, constant) };
		default:
			return { ...f, left: instantiate(f.left, variable, constant), right: instantiate(f.right, variable, constant) };
	}
}

/**
 * @typedef {{ kind: 'seguida' | 'dividida'; ramas: Formula[][] }
 *   | { kind: 'universal' | 'existencial'; con: (constant: string) => Formula }} Rule
 */

/** Quita las dobles negaciones del principio. @param {Formula} f @returns {Formula} */
const strip = (f) => (f.type === 'not' && f.arg.type === 'not' ? strip(f.arg.arg) : f);

/** Si empieza por una doble negación, que se puede quitar. @param {Formula} f */
export const isDouble = (f) => strip(f) !== f;

/**
 * La regla que corresponde a una fórmula, o null si es un literal y no se le aplica ninguna. La de una
 * doble negación es la de la fórmula sin ella: quitarla no gasta un paso, aunque se puede (`isDouble`).
 * @param {Formula} formula
 * @returns {Rule | null}
 */
export function ruleOf(formula) {
	const f = strip(formula);
	switch (f.type) {
		case 'and':
			return { kind: 'seguida', ramas: [[f.left, f.right]] };
		case 'or':
			return { kind: 'dividida', ramas: [[f.left], [f.right]] };
		case 'imp':
			return { kind: 'dividida', ramas: [[negate(f.left)], [f.right]] };
		case 'iff':
			return { kind: 'dividida', ramas: [[f.left, f.right], [negate(f.left), negate(f.right)]] };
		case 'forall':
			return { kind: 'universal', con: (constant) => instantiate(f.body, f.variable, constant) };
		case 'exists':
			return { kind: 'existencial', con: (constant) => instantiate(f.body, f.variable, constant) };
		case 'not':
			break;
		default:
			return null;
	}
	const inner = f.arg;
	switch (inner.type) {
		case 'and':
			return { kind: 'dividida', ramas: [[negate(inner.left)], [negate(inner.right)]] };
		case 'or':
			return { kind: 'seguida', ramas: [[negate(inner.left), negate(inner.right)]] };
		case 'imp':
			return { kind: 'seguida', ramas: [[inner.left, negate(inner.right)]] };
		case 'iff':
			return { kind: 'dividida', ramas: [[inner.left, negate(inner.right)], [negate(inner.left), inner.right]] };
		case 'forall':
			return { kind: 'existencial', con: (constant) => negate(instantiate(inner.body, inner.variable, constant)) };
		case 'exists':
			return { kind: 'universal', con: (constant) => negate(instantiate(inner.body, inner.variable, constant)) };
		default:
			return null;
	}
}

/** Un árbol con las fórmulas iniciales, una debajo de otra. @param {Formula[]} initial @returns {Tree} */
export function createTree(initial) {
	/** @type {Tree} */
	const tree = { nodes: [], closed: new Map(), steps: [] };
	initial.reduce((/** @type {number | null} */ parent, formula) => addNode(tree, formula, parent, null), null);
	return tree;
}

/** @param {Tree} tree @param {Formula} formula @param {number | null} parent @param {number | null} source */
function addNode(tree, formula, parent, source) {
	const id = tree.nodes.length + 1;
	tree.nodes.push({ id, formula, parent, children: [], source });
	if (parent !== null) nodeOf(tree, parent).children.push(id);
	return id;
}

/** @param {Tree} tree @param {number} id */
export const nodeOf = (tree, id) => tree.nodes[id - 1];

/** Los nodos de una rama, de la raíz a la hoja. @param {Tree} tree @param {number} leaf @returns {Node[]} */
export function branch(tree, leaf) {
	const path = [];
	for (/** @type {number | null} */ let id = leaf; id !== null; id = nodeOf(tree, id).parent) path.unshift(nodeOf(tree, id));
	return path;
}

/**
 * Las hojas de las ramas abiertas; con `through`, solo las que pasan por ese nodo.
 * @param {Tree} tree
 * @param {number} [through]
 */
export function openLeaves(tree, through) {
	return tree.nodes
		.filter((node) => node.children.length === 0 && !tree.closed.has(node.id))
		.filter((node) => through === undefined || branch(tree, node.id).some((other) => other.id === through))
		.map((node) => node.id);
}

/** Aplica un paso, sin mirar si es correcto. @param {Tree} tree @param {Step} step */
export function applyStep(tree, step) {
	if (step.tipo === 'cierre') tree.closed.set(step.hoja, step.con);
	else {
		for (const leaf of openLeaves(tree, step.de)) {
			for (const formulas of step.ramas) formulas.reduce((parent, formula) => addNode(tree, formula, parent, step.de), leaf);
		}
	}
	tree.steps.push(step);
	return tree;
}

/** El árbol que sale de unos pasos. @param {Formula[]} initial @param {Step[]} steps */
export const buildTree = (initial, steps) => steps.reduce(applyStep, createTree(initial));

/** @param {Formula[]} a @param {Formula[]} b En cualquier orden. */
function sameSet(a, b) {
	if (a.length !== b.length) return false;
	const rest = [...b];
	return a.every((formula) => {
		const index = rest.findIndex((other) => alike(other, formula));
		if (index === -1) return false;
		rest.splice(index, 1);
		return true;
	});
}

/** Dos constantes o una: con `P ∧ P` también vale escribir `P` una vez. @param {Formula[]} formulas */
const unique = (formulas) => formulas.filter((formula, index) => !formulas.slice(0, index).some((other) => alike(other, formula)));

/** Las constantes que explican `result` como caso de la regla de un cuantificador. @param {(c: string) => Formula} make @param {Formula} result */
const witnesses = (make, result) => [...new Set([...constantsOf([result]), 'a'])].filter((constant) => alike(make(constant), result));

/**
 * @typedef {{ code: string; details?: Record<string, string> }} Problem
 */

const text = (/** @type {Formula} */ f) => format(f, 'estricto');
const list = (/** @type {Formula[]} */ formulas) => formulas.map(text).join(', ');

/** Si el paso solo quita la doble negación de la fórmula: de `¬¬A`, `A`. @param {Formula} formula @param {Step} step */
const isRemoval = (formula, step) =>
	step.tipo === 'regla' && step.ramas.length === 1 && step.ramas[0].length === 1 && alike(step.ramas[0][0], formula) && !sameFormula(step.ramas[0][0], formula);

/**
 * El fallo de un paso sobre el árbol que hay antes de darlo, o null si es correcto. Códigos:
 * - `literal`: a un literal no se le aplica ninguna regla;
 * - `no-open`: todas las ramas que pasan por la fórmula están cerradas;
 * - `split` / `no-split`: la regla divide la rama y no se ha dividido, o al revés;
 * - `result`: lo que se añade no es lo que sale (`details.expected`);
 * - `instance`: no es la fórmula con una constante en lugar de la variable;
 * - `not-new`: la constante de un existencial ya estaba en la rama (`details.c`);
 * - `repeated`: esa regla ya se había aplicado ahí;
 * - `not-contradictory`: las dos fórmulas con las que se cierra no se contradicen.
 * @param {Tree} tree
 * @param {Step} step
 * @returns {Problem | null}
 */
export function stepProblem(tree, step) {
	if (step.tipo === 'cierre') {
		const [a, b] = step.con.map((id) => nodeOf(tree, id).formula);
		return contradictory(a, b) ? null : { code: 'not-contradictory', details: { a: text(a), b: text(b) } };
	}
	const { formula } = nodeOf(tree, step.de);
	const rule = ruleOf(formula);
	const removes = isDouble(formula) && isRemoval(formula, step);
	if (!rule && !removes) return { code: 'literal' };
	const leaves = openLeaves(tree, step.de);
	if (leaves.length === 0) return { code: 'no-open' };
	const every = tree.steps.filter((other) => other.tipo === 'regla' && other.de === step.de);
	if (removes) return every.some((other) => isRemoval(formula, other)) ? { code: 'repeated' } : null;
	if (!rule) return { code: 'literal' };
	const earlier = every.filter((other) => !isRemoval(formula, other));

	if ('ramas' in rule) {
		if (rule.kind === 'dividida' && step.ramas.length === 1) return { code: 'split' };
		if (rule.kind === 'seguida' && step.ramas.length > 1) return { code: 'no-split' };
		const [first, second] = rule.ramas.map(unique);
		const [one, other] = step.ramas.map(unique);
		const matches = second === undefined ? sameSet(first, one) : (sameSet(first, one) && sameSet(second, other)) || (sameSet(first, other) && sameSet(second, one));
		if (!matches || step.ramas.some((formulas) => formulas.some((f) => sameFormula(f, formula)))) {
			return { code: rule.kind === 'dividida' ? 'result-split' : 'result', details: { expected: list(rule.ramas[0]), other: rule.ramas[1] ? list(rule.ramas[1]) : '' } };
		}
		return earlier.length > 0 ? { code: 'repeated' } : null;
	}

	if (step.ramas.length > 1) return { code: 'no-split' };
	if (step.ramas[0].length !== 1) return { code: 'one-instance' };
	const [result] = step.ramas[0];
	const constants = witnesses(rule.con, result);
	if (constants.length === 0) return { code: 'instance', details: { example: text(rule.con('a')) } };
	if (earlier.some((other) => other.tipo === 'regla' && alike(other.ramas[0][0], result))) return { code: 'repeated' };
	if (rule.kind === 'existencial') {
		if (earlier.length > 0) return { code: 'repeated' };
		const used = new Set(leaves.flatMap((leaf) => constantsOf(branch(tree, leaf).map((node) => node.formula))));
		// Si la variable no aparece en la fórmula, no hay constante que comprobar.
		const vacuous = alike(rule.con('a'), rule.con('b'));
		if (!vacuous && constants.every((constant) => used.has(constant))) return { code: 'not-new', details: { c: constants[0] } };
	}
	return null;
}

/** Si se ha aplicado ya la regla de una fórmula, o de otra igual de la rama. @param {Tree} tree @param {Node[]} nodes @param {Formula} formula */
const applied = (tree, nodes, formula) =>
	nodes.some((node) => alike(node.formula, formula) && tree.steps.some((step) => step.tipo === 'regla' && step.de === node.id && nodes.some((other) => other.source === node.id)));

/** Dos fórmulas de una rama que se contradicen, o null. @param {Node[]} nodes @returns {[number, number] | null} */
export function contradiction(nodes) {
	for (const [index, node] of nodes.entries()) {
		const other = nodes.slice(0, index).find((previous) => contradictory(previous.formula, node.formula));
		if (other) return [other.id, node.id];
	}
	return null;
}

/**
 * La primera fórmula de una rama cuya regla falta por aplicar, o null si la rama está completa. Si lo que
 * saldría de una fórmula ya está en la rama, no hace falta aplicarla; con `tree`, sí se exige en las
 * conectivas (así se resuelve y se dibuja, como en la teoría; al corregir no se pide).
 * @param {Node[]} nodes
 * @param {Tree} [tree]
 * @returns {{ node: Node; constant?: string } | null}
 */
export function pending(nodes, tree) {
	const formulas = nodes.map((node) => node.formula);
	const has = (/** @type {Formula} */ formula) => formulas.some((other) => alike(other, formula));
	const constants = constantsOf(formulas);
	for (const node of nodes) {
		const rule = ruleOf(node.formula);
		if (!rule) continue;
		if ('ramas' in rule) {
			if (!(tree ? applied(tree, nodes, node.formula) : rule.ramas.some((part) => part.every(has)))) return { node };
		} else if (rule.kind === 'existencial') {
			if (!(constants.length > 0 ? constants : ['a']).some((constant) => has(rule.con(constant)))) return { node };
		} else {
			const missing = (constants.length > 0 ? constants : ['a']).find((constant) => !has(rule.con(constant)));
			if (missing !== undefined) return { node, constant: missing };
		}
	}
	return null;
}

/**
 * @typedef {{ ok: true; abiertas: number[]; completa: number | null }
 *   | { ok: false; paso: number | null; nodo: number | null; code: string; details?: Record<string, string> }} TreeCheck
 */

/**
 * Corrige los pasos y dice cómo queda el árbol: las hojas de las ramas abiertas y, entre ellas, una
 * completa. Códigos, además de los de `stepProblem`:
 * - `unclosed`: una rama abierta tiene una contradicción y se puede cerrar;
 * - `unfinished`: quedan ramas abiertas y ninguna está completa (`details.formula`).
 * @param {Formula[]} initial
 * @param {Step[]} steps
 * @returns {TreeCheck}
 */
export function checkTree(initial, steps) {
	const tree = createTree(initial);
	for (const [index, step] of steps.entries()) {
		const problem = stepProblem(tree, step);
		if (problem) return { ok: false, paso: index, nodo: step.tipo === 'regla' ? step.de : step.hoja, ...problem };
		applyStep(tree, step);
	}
	const abiertas = openLeaves(tree);
	if (abiertas.length === 0) return { ok: true, abiertas, completa: null };
	/** @type {TreeCheck | null} */
	let problem = null;
	for (const leaf of abiertas) {
		const nodes = branch(tree, leaf);
		const pair = contradiction(nodes);
		if (pair) {
			problem ??= { ok: false, paso: null, nodo: leaf, code: 'unclosed', details: { a: String(pair[0]), b: String(pair[1]) } };
			continue;
		}
		const next = pending(nodes);
		if (!next) return { ok: true, abiertas, completa: leaf };
		problem ??= {
			ok: false, paso: null, nodo: next.node.id, code: next.constant ? 'unfinished-universal' : 'unfinished',
			details: { n: String(next.node.id), formula: text(next.node.formula), c: next.constant ?? '' },
		};
	}
	return /** @type {TreeCheck} */ (problem);
}

/** Pasos como mucho del resolutor: con predicados, un árbol puede no terminar nunca. */
export const MAX_STEPS = 24;
/** Sin cuantificadores siempre termina: es solo un tope de seguridad. */
const MAX_STEPS_PROPOSITIONAL = 400;

/** @param {Formula[]} initial */
const limitOf = (initial) => (initial.some((f) => /[∀∃]/.test(format(f))) ? MAX_STEPS : MAX_STEPS_PROPOSITIONAL);
const NAMES = 'abcdefghijklmnopqrst';

/**
 * Los pasos posibles ahora, del más al menos conveniente: cerrar, seguir en la misma rama, los
 * existenciales, los universales y, lo último, dividir.
 * @param {Tree} tree
 * @returns {Step[][]} Grupos de pasos; dentro de cada grupo valen todos igual.
 */
function options(tree) {
	const leaves = openLeaves(tree);
	for (const leaf of leaves) {
		const pair = contradiction(branch(tree, leaf));
		if (pair) return [[{ tipo: 'cierre', hoja: leaf, con: pair }]];
	}
	/** @type {Step[][]} */
	const groups = [[], [], [], []];
	const live = new Set(leaves.flatMap((leaf) => branch(tree, leaf).map((node) => node.id)));
	for (const id of [...live].sort((a, b) => a - b)) {
		const rule = ruleOf(nodeOf(tree, id).formula);
		if (!rule) continue;
		const below = openLeaves(tree, id).map((leaf) => branch(tree, leaf).map((node) => node.formula));
		const earlier = tree.steps.filter((other) => other.tipo === 'regla' && other.de === id);
		if ('ramas' in rule) {
			if (openLeaves(tree, id).every((leaf) => applied(tree, branch(tree, leaf), nodeOf(tree, id).formula))) continue;
			groups[rule.kind === 'seguida' ? 0 : 3].push({ tipo: 'regla', de: id, ramas: rule.ramas.map(unique) });
			continue;
		}
		const constants = constantsOf(below.flat());
		if (rule.kind === 'existencial') {
			if (earlier.length > 0) continue;
			const fresh = [...NAMES].find((name) => !constants.includes(name));
			if (fresh) groups[1].push({ tipo: 'regla', de: id, ramas: [[rule.con(fresh)]] });
			continue;
		}
		for (const constant of constants.length > 0 ? constants : ['a']) {
			const result = rule.con(constant);
			if (below.every((formulas) => formulas.some((other) => alike(other, result)))) continue;
			if (earlier.some((other) => other.tipo === 'regla' && alike(other.ramas[0][0], result))) continue;
			groups[2].push({ tipo: 'regla', de: id, ramas: [[result]] });
		}
	}
	return groups.filter((group) => group.length > 0);
}

/** Si no queda ninguna rama por cerrar y están todas cerradas o hay una completa. @param {Tree} tree */
function finished(tree) {
	const paths = openLeaves(tree).map((leaf) => branch(tree, leaf));
	return paths.every((nodes) => contradiction(nodes) === null) && (paths.length === 0 || paths.some((nodes) => pending(nodes, tree) === null));
}

/** Cuántas ramas abiertas y sin contradicción quedan tras un paso. @param {Formula[]} initial @param {Tree} tree @param {Step} step */
const left = (initial, tree, step) => {
	const next = buildTree(initial, [...tree.steps, step]);
	return openLeaves(next).filter((leaf) => contradiction(branch(next, leaf)) === null).length;
};

/**
 * Termina el árbol sin pensar mucho: si algún paso deja menos ramas por cerrar, ese; si no, el primero.
 * @param {Formula[]} initial
 * @param {Step[]} steps
 * @returns {Tree | null}
 */
function finish(initial, steps) {
	const tree = buildTree(initial, steps);
	while (!finished(tree)) {
		if (tree.steps.length >= limitOf(initial)) return null;
		const groups = options(tree);
		if (groups.length === 0) return null;
		const now = openLeaves(tree).length;
		applyStep(tree, groups.flat().find((step) => step.tipo === 'regla' && left(initial, tree, step) < now) ?? groups[0][0]);
	}
	return tree;
}

/**
 * Resuelve un árbol: los pasos hasta cerrar todas las ramas o dejar una abierta y completa. En cada
 * paso prueba las alternativas y se queda con la que da el árbol más pequeño. Null si no termina.
 * @param {Formula[]} initial
 * @returns {Tree | null}
 */
export function solve(initial) {
	/** @type {Step[]} */
	let steps = [];
	for (;;) {
		const tree = buildTree(initial, steps);
		if (finished(tree)) return tree;
		if (steps.length >= limitOf(initial)) return null;
		const groups = options(tree);
		if (groups.length === 0) return null;
		// Cerrar y no dividir no se discuten; entre lo demás, lo que acabe antes.
		const candidates = groups[0].length === 1 && groups[0][0].tipo === 'cierre' ? groups[0] : groups.flat();
		/** @type {{ size: number; step: Step } | null} */
		let best = null;
		for (const step of candidates) {
			const end = finish(initial, [...steps, step]);
			if (end && (best === null || end.nodes.length < best.size)) best = { size: end.nodes.length, step };
		}
		steps = [...steps, best?.step ?? candidates[0]];
	}
}

/**
 * Las fórmulas con las que empieza el árbol de un razonamiento: las premisas y la conclusión negada.
 * @param {Formula[]} premises
 * @param {Formula} conclusion
 */
export const initialOf = (premises, conclusion) => [...premises, negate(conclusion)];
