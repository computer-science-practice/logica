// @ts-check
// Corrector de deducción natural, línea a línea, con la notación del temario (temas 3 y 8).
//
// Cada línea tiene un nivel (0 fuera de toda subdeducción; cada hipótesis H abre un nivel más),
// una fórmula, una regla y las líneas que cita: sueltas (`1, 3`) o subdeducciones enteras
// (`4-5`). Una H en el mismo nivel que la línea anterior cierra esa subdeducción y abre otra al
// lado (en el temario se separan con una línea en blanco).
//
// El corrector dice la primera línea que falla y por qué. Sirve para la lógica de enunciados y
// para la de predicados (reglas de los cuantificadores con sus restricciones).

import { isBinary, parse, sameFormula, sameTerm, FormulaError } from './formula.js';

/** @typedef {import('./formula.js').Formula} Formula */
/** @typedef {import('./formula.js').Term} Term */

/** Reglas por grupos, para decir cuáles se pueden usar en cada ejercicio. */
export const RULE_GROUPS = /** @type {const} */ ({
	basicas: ['P', 'H', 'It', 'I∧', 'E∧', 'I∨', 'E∨', 'I→', 'E→', 'I¬', 'E¬'],
	derivadas: ['SH', 'MT', 'SD', 'QS'],
	equivalencias: ['DN', 'CR', 'ID', 'DM', 'NI', 'Exp', 'Conm'],
	teoremas: ['TE', 'PNC'],
	cuantificadores: ['E∀', 'I∀', 'E∃', 'I∃'],
});

/** Todas las reglas, en el orden en que se ofrecen. */
export const RULES = Object.values(RULE_GROUPS).flat();

/** Otras formas de escribir una regla (teclado normal, nombres largos). */
const RULE_ALIASES = {
	'I&': 'I∧', 'E&': 'E∧', 'I|': 'I∨', 'E|': 'E∨', 'I->': 'I→', 'E->': 'E→', 'I~': 'I¬', 'E~': 'E¬',
	'IA': 'I∀', 'EA': 'E∀', 'IE': 'I∃', 'EE': 'E∃', 'De Morgan': 'DM',
};

/**
 * Nombre canónico de una regla escrita a mano, o null si no existe.
 * @param {string} text
 */
export function ruleName(text) {
	const clean = text.trim();
	if (/** @type {readonly string[]} */ (RULES).includes(clean)) return clean;
	return RULE_ALIASES[/** @type {keyof typeof RULE_ALIASES} */ (clean)] ?? null;
}

/**
 * Una línea tal como la escribe el alumno.
 * @typedef {object} LineInput
 * @property {number} depth Nivel de subdeducción (0 = fuera).
 * @property {string} formula
 * @property {string} rule
 * @property {string} [refs] Líneas citadas: `1, 3` o `4-5`.
 */

/**
 * Resultado de la corrección. `line` es el índice (desde 0) de la línea que falla.
 * @typedef {{ ok: true }
 *   | { ok: false; line: number; code: string; details?: Record<string, string> }} DeductionCheck
 */

/** @typedef {{ kind: 'line'; n: number } | { kind: 'range'; from: number; to: number }} Ref */

/**
 * @typedef {object} Sub Subdeducción.
 * @property {number} id
 * @property {number} start Índice de la hipótesis.
 * @property {number} end Índice de su última línea.
 * @property {number[]} path Subdeducciones abiertas en la hipótesis, incluida ella misma.
 */

/**
 * @typedef {object} Options
 * @property {boolean} [predicates] Lógica de predicados.
 * @property {readonly string[]} [rules] Reglas permitidas (por defecto, todas).
 * @property {string} [convention] Convenio con el que se leen las líneas (por defecto, el
 *   estricto). Las premisas y la conclusión ya vienen leídas.
 */

class LineError extends Error {
	/** @param {string} code @param {Record<string, string>} [details] */
	constructor(code, details) {
		super(code);
		this.code = code;
		this.details = details;
	}
}

/**
 * Lee la lista de líneas citadas: `1, 3`, `4-5`, `1, 4-5, 6-7`.
 * @param {string} text
 * @returns {Ref[] | null} null si no se entiende.
 */
export function parseRefs(text) {
	const clean = text.trim();
	if (!clean) return [];
	const parts = clean.split(/\s*[,;]\s*|\s+/).filter(Boolean);
	/** @type {Ref[]} */
	const refs = [];
	for (const part of parts) {
		const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part);
		if (!match) return null;
		if (match[2]) refs.push({ kind: 'range', from: Number(match[1]), to: Number(match[2]) });
		else refs.push({ kind: 'line', n: Number(match[1]) });
	}
	return refs;
}

/**
 * Corrige una deducción.
 * @param {Formula[]} premises
 * @param {Formula} conclusion
 * @param {LineInput[]} input
 * @param {Options} [options]
 * @returns {DeductionCheck}
 */
export function checkDeduction(premises, conclusion, input, options = {}) {
	const { predicates = false, rules = RULES, convention = 'estricto' } = options;
	if (input.length === 0) return { ok: false, line: 0, code: 'empty' };

	/** @type {Formula[]} */
	const formulas = [];
	/** @type {number[][]} */
	const paths = [];
	/** @type {Sub[]} */
	const subs = [];
	/** @type {Sub[]} */
	const open = [];
	/** Constantes introducidas con E∃: dónde y de qué variables dependen. */
	/** @type {Map<string, { line: number; deps: Set<string> }>} */
	const witnesses = new Map();
	const fixedConstants = new Set([...premises, conclusion].flatMap((formula) => [...constantsOf(formula)]));

	for (let i = 0; i < input.length; i++) {
		const line = input[i];
		try {
			// La fórmula.
			let formula;
			try {
				formula = parse(line.formula, convention, { predicates });
			} catch (error) {
				if (error instanceof FormulaError) throw new LineError('formula', { message: error.message });
				throw error;
			}
			const rule = ruleName(line.rule);
			if (!rule) throw new LineError(line.rule.trim() ? 'unknown-rule' : 'missing-rule', { rule: line.rule.trim() });
			if (!rules.includes(rule)) throw new LineError('rule-not-allowed', { rule });

			// El nivel: solo una hipótesis abre subdeducción, y de una en una.
			const depth = line.depth;
			if (!Number.isInteger(depth) || depth < 0) throw new LineError('depth');
			if (rule === 'H') {
				if (depth === 0) throw new LineError('hypothesis-outside');
				if (depth > open.length + 1) throw new LineError('depth-jump');
				while (open.length >= depth) close();
				const sub = { id: subs.length, start: i, end: i, path: [] };
				open.push(sub);
				sub.path = open.map((s) => s.id);
				subs.push(sub);
			} else {
				if (depth > open.length) throw new LineError(open.length === depth - 1 ? 'open-without-hypothesis' : 'depth-jump');
				while (open.length > depth) close();
			}
			const path = open.map((s) => s.id);
			for (const sub of open) sub.end = i;
			formulas.push(formula);
			paths.push(path);

			// Las líneas citadas.
			const refs = parseRefs(line.refs ?? '');
			if (!refs) throw new LineError('refs-format');
			const singles = /** @type {number[]} */ ([]);
			const ranges = /** @type {Sub[]} */ ([]);
			for (const ref of refs) {
				if (ref.kind === 'line') {
					const j = ref.n - 1;
					if (j < 0 || j >= i) throw new LineError('ref-order', { ref: String(ref.n) });
					if (!isPrefix(paths[j], path)) throw new LineError('ref-closed', { ref: String(ref.n) });
					singles.push(j);
				} else {
					const sub = subs.find((s) => s.start === ref.from - 1 && s.end === ref.to - 1 && s.end < i);
					if (!sub) throw new LineError('ref-range', { ref: `${ref.from}-${ref.to}` });
					if (!isPrefix(sub.path.slice(0, -1), path) || open.includes(sub)) {
						throw new LineError('ref-range', { ref: `${ref.from}-${ref.to}` });
					}
					ranges.push(sub);
				}
			}

			const context = { i, formula, singles, ranges, formulas, paths, subs, open, premises, witnesses, fixedConstants, rule };
			applyRule(context);

			// Una constante de E∃ no sale del nivel donde se introdujo.
			for (const name of constantsOf(formula)) {
				const witness = witnesses.get(name);
				if (witness && witness.line !== i && !isPrefix(paths[witness.line], path)) {
					throw new LineError('local-constant', { constant: name });
				}
			}
		} catch (error) {
			if (error instanceof LineError) return { ok: false, line: i, code: error.code, details: error.details };
			throw error;
		}
	}

	const last = input.length - 1;
	if (open.length > 0) return { ok: false, line: last, code: 'open-subdeduction' };
	if (!sameFormula(formulas[last], conclusion)) return { ok: false, line: last, code: 'not-conclusion' };
	for (const name of constantsOf(conclusion)) {
		if (witnesses.has(name)) return { ok: false, line: witnesses.get(name)?.line ?? last, code: 'new-constant', details: { constant: name } };
	}
	return { ok: true };

	function close() {
		open.pop();
	}
}

/**
 * @param {number[]} prefix
 * @param {number[]} path
 */
function isPrefix(prefix, path) {
	return prefix.length <= path.length && prefix.every((id, index) => path[index] === id);
}

/**
 * Comprueba que la regla permite escribir la fórmula a partir de las líneas citadas.
 * @param {{ i: number; formula: Formula; singles: number[]; ranges: Sub[]; formulas: Formula[];
 *   paths: number[][]; subs: Sub[]; open: Sub[]; premises: Formula[];
 *   witnesses: Map<string, { line: number; deps: Set<string> }>; fixedConstants: Set<string>; rule: string }} c
 */
function applyRule(c) {
	const { formula, singles, ranges, formulas, rule } = c;
	const f = (/** @type {number} */ j) => formulas[j];
	/** @param {number} lines @param {number} [subdeductions] */
	const expect = (lines, subdeductions = 0) => {
		if (singles.length !== lines || ranges.length !== subdeductions) {
			throw new LineError('refs-count', { rule, lines: String(lines), ranges: String(subdeductions) });
		}
	};
	const fail = () => {
		throw new LineError('wrong', { rule });
	};
	/** @param {Formula} node @param {string} type @param {string} connective */
	const need = (node, type, connective) => {
		if (node.type !== type) throw new LineError('main-connective', { rule, connective });
	};
	const hyp = (/** @type {Sub} */ sub) => formulas[sub.start];
	const end = (/** @type {Sub} */ sub) => formulas[sub.end];

	switch (rule) {
		case 'P':
			expect(0);
			if (c.paths[c.i].length > 0) throw new LineError('premise-inside');
			if (!c.premises.some((premise) => sameFormula(premise, formula))) throw new LineError('not-premise');
			return;
		case 'H':
			expect(0);
			return;
		case 'It':
			expect(1);
			if (!sameFormula(f(singles[0]), formula)) fail();
			return;
		case 'I∧': {
			expect(2);
			need(formula, 'and', '∧');
			const [a, b] = singles.map(f);
			const and = /** @type {Extract<Formula, { type: 'and' }>} */ (formula);
			const ok = (sameFormula(and.left, a) && sameFormula(and.right, b)) || (sameFormula(and.left, b) && sameFormula(and.right, a));
			if (!ok) fail();
			return;
		}
		case 'E∧': {
			expect(1);
			const source = f(singles[0]);
			need(source, 'and', '∧');
			const and = /** @type {Extract<Formula, { type: 'and' }>} */ (source);
			if (!sameFormula(and.left, formula) && !sameFormula(and.right, formula)) fail();
			return;
		}
		case 'I∨': {
			expect(1);
			need(formula, 'or', '∨');
			const or = /** @type {Extract<Formula, { type: 'or' }>} */ (formula);
			const source = f(singles[0]);
			if (!sameFormula(or.left, source) && !sameFormula(or.right, source)) fail();
			return;
		}
		case 'E∨': {
			expect(1, 2);
			const source = f(singles[0]);
			need(source, 'or', '∨');
			const or = /** @type {Extract<Formula, { type: 'or' }>} */ (source);
			const [r1, r2] = ranges;
			const cases =
				(sameFormula(hyp(r1), or.left) && sameFormula(hyp(r2), or.right)) ||
				(sameFormula(hyp(r1), or.right) && sameFormula(hyp(r2), or.left));
			if (!cases) throw new LineError('cases', { rule });
			if (!sameFormula(end(r1), formula) || !sameFormula(end(r2), formula)) fail();
			return;
		}
		case 'I→': {
			expect(0, 1);
			need(formula, 'imp', '→');
			const imp = /** @type {Extract<Formula, { type: 'imp' }>} */ (formula);
			const [sub] = ranges;
			if (!sameFormula(imp.left, hyp(sub)) || !sameFormula(imp.right, end(sub))) fail();
			return;
		}
		case 'E→': {
			expect(2);
			const [a, b] = singles.map(f);
			const fits = (/** @type {Formula} */ imp, /** @type {Formula} */ arg) =>
				imp.type === 'imp' && sameFormula(imp.left, arg) && sameFormula(imp.right, formula);
			if (!fits(a, b) && !fits(b, a)) {
				if (a.type !== 'imp' && b.type !== 'imp') throw new LineError('main-connective', { rule, connective: '→' });
				fail();
			}
			return;
		}
		case 'I¬': {
			expect(0, 1);
			need(formula, 'not', '¬');
			const [sub] = ranges;
			if (!sameFormula(/** @type {Extract<Formula, { type: 'not' }>} */ (formula).arg, hyp(sub))) fail();
			// Una contradicción (B y ¬B) en el nivel de la subdeducción.
			const own = [];
			for (let j = sub.start; j <= sub.end; j++) if (c.paths[j].length === sub.path.length && c.paths[j].at(-1) === sub.id) own.push(formulas[j]);
			const contradiction = own.some((b) => own.some((nb) => nb.type === 'not' && sameFormula(nb.arg, b)));
			if (!contradiction) throw new LineError('no-contradiction');
			return;
		}
		case 'E¬': {
			expect(1);
			const source = f(singles[0]);
			if (source.type !== 'not' || source.arg.type !== 'not') throw new LineError('main-connective', { rule, connective: '¬¬' });
			if (!sameFormula(source.arg.arg, formula)) fail();
			return;
		}
		case 'SH': {
			expect(2);
			need(formula, 'imp', '→');
			const [a, b] = singles.map(f);
			const goal = /** @type {Extract<Formula, { type: 'imp' }>} */ (formula);
			const chain = (/** @type {Formula} */ x, /** @type {Formula} */ y) =>
				x.type === 'imp' && y.type === 'imp' && sameFormula(x.right, y.left) && sameFormula(goal.left, x.left) && sameFormula(goal.right, y.right);
			if (!chain(a, b) && !chain(b, a)) fail();
			return;
		}
		case 'MT': {
			expect(2);
			need(formula, 'not', '¬');
			const [a, b] = singles.map(f);
			const goal = /** @type {Extract<Formula, { type: 'not' }>} */ (formula);
			const fits = (/** @type {Formula} */ imp, /** @type {Formula} */ neg) =>
				imp.type === 'imp' && neg.type === 'not' && sameFormula(neg.arg, imp.right) && sameFormula(goal.arg, imp.left);
			if (!fits(a, b) && !fits(b, a)) fail();
			return;
		}
		case 'SD': {
			expect(2);
			const [a, b] = singles.map(f);
			const fits = (/** @type {Formula} */ or, /** @type {Formula} */ neg) =>
				or.type === 'or' &&
				neg.type === 'not' &&
				((sameFormula(neg.arg, or.left) && sameFormula(formula, or.right)) || (sameFormula(neg.arg, or.right) && sameFormula(formula, or.left)));
			if (!fits(a, b) && !fits(b, a)) fail();
			return;
		}
		case 'QS': {
			expect(2);
			const [a, b] = singles.map(f);
			const opposite = (a.type === 'not' && sameFormula(a.arg, b)) || (b.type === 'not' && sameFormula(b.arg, a));
			if (!opposite) throw new LineError('no-contradiction');
			return;
		}
		case 'TE': {
			expect(0);
			const ok = formula.type === 'or' && formula.right.type === 'not' && sameFormula(formula.right.arg, formula.left);
			if (!ok) throw new LineError('not-theorem', { rule });
			return;
		}
		case 'PNC': {
			expect(0);
			const ok =
				formula.type === 'not' &&
				formula.arg.type === 'and' &&
				formula.arg.right.type === 'not' &&
				sameFormula(formula.arg.right.arg, formula.arg.left);
			if (!ok) throw new LineError('not-theorem', { rule });
			return;
		}
		case 'E∀': {
			expect(1);
			const source = f(singles[0]);
			need(source, 'forall', '∀');
			const all = /** @type {Extract<Formula, { type: 'forall' }>} */ (source);
			if (instanceTerm(all.body, all.variable, formula) === undefined) fail();
			return;
		}
		case 'I∃': {
			expect(1);
			need(formula, 'exists', '∃');
			const some = /** @type {Extract<Formula, { type: 'exists' }>} */ (formula);
			if (instanceTerm(some.body, some.variable, f(singles[0])) === undefined) fail();
			return;
		}
		case 'E∃': {
			expect(1);
			const source = f(singles[0]);
			need(source, 'exists', '∃');
			const some = /** @type {Extract<Formula, { type: 'exists' }>} */ (source);
			const term = instanceTerm(some.body, some.variable, formula);
			if (term === undefined) fail();
			if (term === null) return; // La variable no aparecía: la fórmula es la misma.
			if (term.type !== 'const') throw new LineError('witness-constant');
			const used = c.fixedConstants.has(term.name) || formulas.slice(0, c.i).some((g) => constantsOf(g).has(term.name));
			if (used || c.witnesses.has(term.name)) throw new LineError('new-constant', { constant: term.name });
			c.witnesses.set(term.name, { line: c.i, deps: freeVariables(source) });
			return;
		}
		case 'I∀': {
			expect(1);
			need(formula, 'forall', '∀');
			const all = /** @type {Extract<Formula, { type: 'forall' }>} */ (formula);
			const source = f(singles[0]);
			const term = instanceTerm(all.body, all.variable, source);
			if (term === undefined) fail();
			if (term === null) return;
			if (term.type !== 'var') throw new LineError('universal-variable');
			const u = term.name;
			// Todas las apariciones de u pasan a ser x.
			if (freeVariables(formula).has(u)) fail();
			// u no está en ninguna hipótesis abierta.
			for (const sub of c.open) {
				if (freeVariables(formulas[sub.start]).has(u)) throw new LineError('universal-hypothesis', { variable: u, line: String(sub.start + 1) });
			}
			// u no viene de un ∀ con un ∃ eliminado dentro de su ámbito.
			for (const name of constantsOf(source)) {
				const witness = c.witnesses.get(name);
				if (witness?.deps.has(u)) throw new LineError('universal-dependency', { variable: u, constant: name });
			}
			return;
		}
		default: {
			const laws = EQUIVALENCES[/** @type {keyof typeof EQUIVALENCES} */ (rule)];
			if (!laws) throw new LineError('unknown-rule', { rule });
			expect(1);
			if (!oneRewrite(f(singles[0]), formula, laws)) fail();
		}
	}
}

// ---------------------------------------------------------------------------------------------
// Equivalencias: se aplican una vez, en cualquier parte de la fórmula y en los dos sentidos.

/** @typedef {(a: Formula, b: Formula) => boolean} Law */

/**
 * Ley a partir de dos esquemas con metavariables A, B, C (en el sentido a → b).
 * @param {string} left
 * @param {string} right
 * @returns {Law}
 */
function schema(left, right) {
	const l = parse(left);
	const r = parse(right);
	return (a, b) => {
		const bindings = new Map();
		return match(l, a, bindings) && match(r, b, bindings);
	};
}

/**
 * Si `node` es una instancia del esquema (metavariables = átomos del esquema).
 * @param {Formula} pattern
 * @param {Formula} node
 * @param {Map<string, Formula>} bindings
 * @returns {boolean}
 */
function match(pattern, node, bindings) {
	if (pattern.type === 'atom') {
		const bound = bindings.get(pattern.name);
		if (bound) return sameFormula(bound, node);
		bindings.set(pattern.name, node);
		return true;
	}
	if (pattern.type !== node.type) return false;
	if (pattern.type === 'not') return match(pattern.arg, /** @type {typeof pattern} */ (node).arg, bindings);
	if (isBinary(pattern)) {
		const other = /** @type {typeof pattern} */ (node);
		return match(pattern.left, other.left, bindings) && match(pattern.right, other.right, bindings);
	}
	return false;
}

/** @param {Law} law @returns {Law} En los dos sentidos. */
const both = (law) => (a, b) => law(a, b) || law(b, a);

/** De Morgan para cuantificadores: ¬∀x A ⊣⊢ ∃x ¬A y ¬∃x A ⊣⊢ ∀x ¬A. */
const quantifierDeMorgan = both((a, b) => {
	if (a.type !== 'not' || (a.arg.type !== 'forall' && a.arg.type !== 'exists')) return false;
	const dual = a.arg.type === 'forall' ? 'exists' : 'forall';
	return b.type === dual && b.variable === a.arg.variable && b.body.type === 'not' && sameFormula(b.body.arg, a.arg.body);
});

/** Conmutatividad de dos cuantificadores seguidos del mismo tipo. */
const quantifierSwap = /** @type {Law} */ ((a, b) => {
	if ((a.type !== 'forall' && a.type !== 'exists') || a.body.type !== a.type) return false;
	const inner = /** @type {Extract<Formula, { type: 'forall' | 'exists' }>} */ (a.body);
	return (
		b.type === a.type &&
		b.body.type === a.type &&
		b.variable === inner.variable &&
		/** @type {typeof inner} */ (b.body).variable === a.variable &&
		sameFormula(/** @type {typeof inner} */ (b.body).body, inner.body)
	);
});

/** Equivalencias del temario, por regla. */
const EQUIVALENCES = /** @type {Record<string, Law[]>} */ ({
	DN: [both(schema('A', '¬¬A'))],
	CR: [both(schema('A → B', '¬B → ¬A'))],
	ID: [both(schema('A → B', '¬A ∨ B'))],
	DM: [both(schema('¬(A ∧ B)', '¬A ∨ ¬B')), both(schema('¬(A ∨ B)', '¬A ∧ ¬B')), quantifierDeMorgan],
	NI: [both(schema('¬(A → B)', 'A ∧ ¬B'))],
	Exp: [both(schema('(A ∧ B) → C', 'A → (B → C)'))],
	Conm: [schema('A ∧ B', 'B ∧ A'), schema('A ∨ B', 'B ∨ A'), quantifierSwap],
});

/**
 * Si `b` sale de `a` aplicando una de las leyes una vez, en una parte de la fórmula.
 * @param {Formula} a
 * @param {Formula} b
 * @param {Law[]} laws
 * @returns {boolean}
 */
export function oneRewrite(a, b, laws) {
	if (laws.some((law) => law(a, b))) return true;
	if (a.type !== b.type) return false;
	if (a.type === 'not') return oneRewrite(a.arg, /** @type {typeof a} */ (b).arg, laws);
	if (a.type === 'forall' || a.type === 'exists') {
		const other = /** @type {typeof a} */ (b);
		return a.variable === other.variable && oneRewrite(a.body, other.body, laws);
	}
	if (isBinary(a)) {
		const other = /** @type {typeof a} */ (b);
		if (sameFormula(a.left, other.left)) return oneRewrite(a.right, other.right, laws);
		if (sameFormula(a.right, other.right)) return oneRewrite(a.left, other.left, laws);
	}
	return false;
}

// ---------------------------------------------------------------------------------------------
// Términos, variables y constantes.

/**
 * Término `t` tal que `pattern` con la variable libre `x` cambiada por `t` da `target`.
 * Devuelve null si `x` no aparece libre y las fórmulas coinciden; undefined si no hay ninguno.
 * No vale un `t` cuyas variables quedarían capturadas por un cuantificador de `pattern`.
 * @param {Formula} pattern
 * @param {string} x
 * @param {Formula} target
 * @returns {Term | null | undefined}
 */
export function instanceTerm(pattern, x, target) {
	/** @type {Term | null} */
	let found = null;
	let ok = true;

	/** @param {Term} p @param {Term} t @param {Set<string>} bound */
	const terms = (p, t, bound) => {
		if (p.type === 'var' && p.name === x && !bound.has(x)) {
			if (termVariables(t).some((v) => bound.has(v))) return false;
			if (found) return sameTerm(found, t);
			found = t;
			return true;
		}
		if (p.type !== t.type || p.name !== t.name) return false;
		if (p.type === 'fn') {
			const args = /** @type {typeof p} */ (t).args;
			return p.args.length === args.length && p.args.every((arg, k) => terms(arg, args[k], bound));
		}
		return true;
	};

	/** @param {Formula} p @param {Formula} t @param {Set<string>} bound @returns {boolean} */
	const walk = (p, t, bound) => {
		if (p.type !== t.type) return false;
		if (p.type === 'atom') return p.name === /** @type {typeof p} */ (t).name;
		if (p.type === 'pred') {
			const other = /** @type {typeof p} */ (t);
			return p.name === other.name && p.args.length === other.args.length && p.args.every((arg, k) => terms(arg, other.args[k], bound));
		}
		if (p.type === 'not') return walk(p.arg, /** @type {typeof p} */ (t).arg, bound);
		if (p.type === 'forall' || p.type === 'exists') {
			const other = /** @type {typeof p} */ (t);
			return p.variable === other.variable && walk(p.body, other.body, new Set([...bound, p.variable]));
		}
		const other = /** @type {Extract<Formula, { left: Formula }>} */ (t);
		return walk(p.left, other.left, bound) && walk(p.right, other.right, bound);
	};

	ok = walk(pattern, target, new Set());
	return ok ? found : undefined;
}

/** @param {Term} term @returns {string[]} */
function termVariables(term) {
	if (term.type === 'var') return [term.name];
	if (term.type === 'fn') return term.args.flatMap(termVariables);
	return [];
}

/** @param {Term} term @returns {string[]} */
function termConstants(term) {
	if (term.type === 'const') return [term.name];
	if (term.type === 'fn') return term.args.flatMap(termConstants);
	return [];
}

/**
 * Variables libres de una fórmula.
 * @param {Formula} formula
 * @returns {Set<string>}
 */
export function freeVariables(formula) {
	/** @type {Set<string>} */
	const free = new Set();
	/** @param {Formula} node @param {Set<string>} bound */
	const walk = (node, bound) => {
		if (node.type === 'atom') return;
		if (node.type === 'pred') {
			for (const v of node.args.flatMap(termVariables)) if (!bound.has(v)) free.add(v);
			return;
		}
		if (node.type === 'not') return walk(node.arg, bound);
		if (node.type === 'forall' || node.type === 'exists') return walk(node.body, new Set([...bound, node.variable]));
		walk(node.left, bound);
		walk(node.right, bound);
	};
	walk(formula, new Set());
	return free;
}

/**
 * Constantes de una fórmula.
 * @param {Formula} formula
 * @returns {Set<string>}
 */
export function constantsOf(formula) {
	/** @type {Set<string>} */
	const found = new Set();
	/** @param {Formula} node */
	const walk = (node) => {
		if (node.type === 'atom') return;
		if (node.type === 'pred') {
			for (const name of node.args.flatMap(termConstants)) found.add(name);
			return;
		}
		if (node.type === 'not') return walk(node.arg);
		if (node.type === 'forall' || node.type === 'exists') return walk(node.body);
		walk(node.left);
		walk(node.right);
	};
	walk(formula);
	return found;
}

// ---------------------------------------------------------------------------------------------
// Soluciones escritas como en el temario.

/**
 * Lee una deducción escrita como en el temario:
 *
 *   (1) P → Q   P
 *   (2) │ P     H
 *   (3) │ Q     E→ 1, 2
 *
 * Entre la fórmula y la regla van al menos dos espacios. Las líneas en blanco se ignoran.
 * @param {string} text
 * @returns {LineInput[]}
 */
export function parseProof(text) {
	return text
		.split('\n')
		.map((row) => row.trimEnd())
		.filter((row) => row.trim())
		.map((row, index) => {
			const match = /^\s*\((\d+)\)\s?((?:\s*│)*)\s*(.*?)\s{2,}(De Morgan|\S+)\s*(.*)$/.exec(row);
			if (!match) throw new Error(`Línea ${index + 1} de la solución mal escrita: "${row}"`);
			const [, number, bars, formula, rule, refs] = match;
			if (Number(number) !== index + 1) throw new Error(`La línea ${index + 1} de la solución lleva el número ${number}.`);
			return { depth: (bars.match(/│/g) ?? []).length, formula, rule, refs: refs.replace(/\s*✗\s*$/, '') };
		});
}
