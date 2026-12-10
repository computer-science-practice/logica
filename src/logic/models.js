// @ts-check
// Semántica de la lógica de predicados (tema 7) en dominios finitos pequeños: interpretaciones
// (dominio, valores de los predicados y objeto de cada constante), valor de una fórmula en una de
// ellas y búsqueda de una interpretación en la que dos fórmulas difieran o que sea un contraejemplo.
//
// Las fórmulas de predicados tienen infinitas interpretaciones, así que aquí solo se recorren las
// de dominios de 1 a 4 objetos, mientras no sean demasiadas. Para corregir formalizaciones basta:
// dos fórmulas de los ejercicios que no son equivalentes ya se distinguen con dominios así.
// Que no aparezca una diferencia no es, en general, una demostración de equivalencia.

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./formula.js').Term} Term */

/**
 * @typedef {{
 *   size: number;
 *   preds: Record<string, Set<string>>;
 *   consts: Record<string, number>;
 *   atoms: Record<string, boolean>;
 * }} Model
 * Interpretación: dominio {1…size}; para cada predicado, las tuplas (como "1,2") que lo hacen
 * verdadero; el objeto de cada constante; y el valor de cada átomo sin argumentos.
 */

/** @typedef {{ preds: Record<string, number>; consts: string[]; atoms: string[] }} Signature */

/** Más interpretaciones que esto por tamaño de dominio no se recorren. */
export const MAX_MODELS = 1 << 16;
export const MAX_SIZE = 4;

/**
 * Predicados (con su número de argumentos), constantes y átomos de unas fórmulas.
 * @param {...Formula} formulas
 * @returns {Signature}
 */
export function signatureOf(...formulas) {
	/** @type {Signature} */
	const signature = { preds: {}, consts: [], atoms: [] };
	const consts = new Set();
	const atoms = new Set();
	/** @param {Term} term */
	const term = (term) => {
		if (term.type === 'const') consts.add(term.name);
		else if (term.type === 'fn') term.args.forEach(term);
	};
	/** @param {Formula} node */
	const walk = (node) => {
		switch (node.type) {
			case 'atom':
				atoms.add(node.name);
				return;
			case 'pred':
				signature.preds[node.name] = Math.max(signature.preds[node.name] ?? 0, node.args.length);
				node.args.forEach(term);
				return;
			case 'not':
				return walk(node.arg);
			case 'forall':
			case 'exists':
				return walk(node.body);
			default:
				walk(node.left);
				walk(node.right);
		}
	};
	formulas.forEach(walk);
	signature.consts = [...consts].sort();
	signature.atoms = [...atoms].sort();
	return signature;
}

/** Usos de un mismo símbolo con distinto número de argumentos. @param {...Formula} formulas @returns {string[]} */
export function arityClashes(...formulas) {
	/** @type {Record<string, Set<number>>} */
	const seen = {};
	/** @param {Formula} node */
	const walk = (node) => {
		if (node.type === 'atom') (seen[node.name] ??= new Set()).add(0);
		else if (node.type === 'pred') (seen[node.name] ??= new Set()).add(node.args.length);
		else if (node.type === 'not') walk(node.arg);
		else if (node.type === 'forall' || node.type === 'exists') walk(node.body);
		else {
			walk(node.left);
			walk(node.right);
		}
	};
	formulas.forEach(walk);
	return Object.keys(seen).filter((name) => seen[name].size > 1);
}

/** Tuplas de objetos de longitud `arity` sobre {1…size}, en orden. @param {number} size @param {number} arity */
export function tuples(size, arity) {
	/** @type {number[][]} */
	let result = [[]];
	for (let i = 0; i < arity; i++) result = result.flatMap((tuple) => Array.from({ length: size }, (_, k) => [...tuple, k + 1]));
	return result;
}

/**
 * Todas las interpretaciones de una signatura con dominios de 1 a MAX_SIZE objetos (los pequeños
 * primero), saltando los tamaños con más de MAX_MODELS interpretaciones.
 * @param {Signature} signature
 * @returns {Generator<Model>}
 */
export function* models(signature) {
	const names = Object.keys(signature.preds).sort();
	for (let size = 1; size <= MAX_SIZE; size++) {
		const cells = names.flatMap((name) => tuples(size, signature.preds[name]).map((tuple) => /** @type {const} */ ([name, tuple.join(',')])));
		const bits = cells.length + signature.atoms.length;
		const constCombos = size ** signature.consts.length;
		if (size > 1 && 2 ** bits * constCombos > MAX_MODELS) break;
		for (let c = 0; c < constCombos; c++) {
			/** @type {Record<string, number>} */
			const consts = {};
			let rest = c;
			for (const name of signature.consts) {
				consts[name] = (rest % size) + 1;
				rest = Math.floor(rest / size);
			}
			for (let mask = 0; mask < 2 ** bits; mask++) {
				/** @type {Record<string, Set<string>>} */
				const preds = Object.fromEntries(names.map((name) => [name, new Set()]));
				cells.forEach(([name, key], index) => {
					if (mask & (1 << index)) preds[name].add(key);
				});
				/** @type {Record<string, boolean>} */
				const atoms = {};
				signature.atoms.forEach((name, index) => (atoms[name] = Boolean(mask & (1 << (cells.length + index)))));
				yield { size, preds, consts, atoms };
			}
		}
	}
}

/**
 * Valor de una fórmula en una interpretación. Las variables libres toman su valor de `env`.
 * @param {Formula} formula
 * @param {Model} model
 * @param {Record<string, number>} [env]
 * @returns {boolean}
 */
export function evaluateIn(formula, model, env = {}) {
	/** @param {Term} term @returns {number} */
	const value = (term) => {
		if (term.type === 'var') {
			if (!(term.name in env)) throw new Error(`La variable ${term.name} está libre.`);
			return env[term.name];
		}
		if (term.type === 'const') {
			if (!(term.name in model.consts)) throw new Error(`Falta el objeto de la constante ${term.name}.`);
			return model.consts[term.name];
		}
		throw new Error('Las funciones no se interpretan.');
	};
	switch (formula.type) {
		case 'atom':
			return Boolean(model.atoms[formula.name]);
		case 'pred':
			return Boolean(model.preds[formula.name]?.has(formula.args.map(value).join(',')));
		case 'not':
			return !evaluateIn(formula.arg, model, env);
		case 'and':
			return evaluateIn(formula.left, model, env) && evaluateIn(formula.right, model, env);
		case 'or':
			return evaluateIn(formula.left, model, env) || evaluateIn(formula.right, model, env);
		case 'imp':
			return !evaluateIn(formula.left, model, env) || evaluateIn(formula.right, model, env);
		case 'iff':
			return evaluateIn(formula.left, model, env) === evaluateIn(formula.right, model, env);
		case 'forall':
		case 'exists': {
			const objects = Array.from({ length: model.size }, (_, k) => k + 1);
			const holds = (/** @type {number} */ object) => evaluateIn(formula.body, model, { ...env, [formula.variable]: object });
			return formula.type === 'forall' ? objects.every(holds) : objects.some(holds);
		}
	}
}

/**
 * Primera interpretación (de las pequeñas) en la que las dos fórmulas cerradas difieren, o null.
 * @param {Formula} a
 * @param {Formula} b
 * @returns {Model | null}
 */
export function differenceIn(a, b) {
	for (const model of models(signatureOf(a, b))) {
		if (evaluateIn(a, model) !== evaluateIn(b, model)) return model;
	}
	return null;
}

/**
 * Contraejemplo de un razonamiento entre las interpretaciones pequeñas, o null si no lo hay.
 * @param {Formula[]} premises
 * @param {Formula} conclusion
 * @returns {Model | null}
 */
export function counterexampleIn(premises, conclusion) {
	for (const model of models(signatureOf(...premises, conclusion))) {
		if (premises.every((premise) => evaluateIn(premise, model)) && !evaluateIn(conclusion, model)) return model;
	}
	return null;
}

/**
 * Describe una interpretación: "D = {1, 2}; E(1) = V, E(2) = F; a = 1".
 * @param {Model} model
 * @param {Signature} signature
 * @param {{ truth: string; falsity: string }} letters
 */
export function describeModel(model, signature, letters) {
	const domain = `D = {${Array.from({ length: model.size }, (_, k) => k + 1).join(', ')}}`;
	const preds = Object.keys(signature.preds).sort().flatMap((name) =>
		tuples(model.size, signature.preds[name]).map((tuple) => {
			const key = tuple.join(',');
			return `${name}(${tuple.join(', ')}) = ${model.preds[name]?.has(key) ? letters.truth : letters.falsity}`;
		}),
	);
	const atoms = signature.atoms.map((name) => `${name} = ${model.atoms[name] ? letters.truth : letters.falsity}`);
	const consts = signature.consts.map((name) => `${name} = ${model.consts[name]}`);
	return [domain, [...atoms, ...preds].join(', '), consts.join(', ')].filter(Boolean).join('; ');
}
