// @ts-check
// Intérprete de Prolog del tema 11: solo lo que entra en el tema (hechos, reglas y consultas).
//
// Un programa es una lista de cláusulas acabadas en punto:
//
//     progenitor(ana, luis).                        % un hecho
//     abuelo(X, Y) :- progenitor(X, Z), progenitor(Z, Y).   % una regla
//
// y una consulta, una lista de objetivos: `?- abuelo(ana, Y).` (el `?-` y el punto son opcionales).
// Las variables empiezan por mayúscula o `_`; las constantes y los predicados, por minúscula (o son
// números). Los términos pueden ser compuestos: `padre(madre(X))`.
//
// Responde como Prolog: resolución con la regla de la izquierda (primero el primer objetivo),
// probando las cláusulas en orden y volviendo atrás cuando un camino falla. La unificación es la del
// tema 10. Además de las respuestas, da la traza paso a paso.
//
// Lo que no entra en el tema (listas, aritmética, corte, negación, disyunción…) da un error claro.

import { unify, applyTerm } from './unification.js';

/** @typedef {import('./formula.js').Term} Term */
/** @typedef {{ type: 'pred'; name: string; args: Term[] }} Goal */
/** @typedef {{ head: Goal; body: Goal[] }} Clause */
/** @typedef {Map<string, Term>} Substitution */

export class PrologError extends Error {
	/**
	 * @param {'syntax' | 'outside' | 'variable-head' | 'empty'} code
	 * `syntax`: no se lee; `outside`: algo que no entra en el tema; `variable-head`: la cabeza de
	 * una regla o un objetivo no es un predicado; `empty`: no hay nada.
	 * @param {number} position Dónde está el problema, en caracteres desde el principio.
	 * @param {Record<string, string>} [details]
	 */
	constructor(code, position, details = {}) {
		super(`${code} ${position} ${JSON.stringify(details)}`);
		this.code = code;
		this.position = position;
		this.details = details;
	}
}

// ── Lectura ──────────────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {{ kind: 'name' | 'var'; text: string; position: number }
 *   | { kind: '(' | ')' | ',' | '.' | ':-' | '?-'; position: number }} Token
 */

/** Lo que no entra en el tema, con un código de qué es (para el mensaje). */
const OUTSIDE = [
	['[', 'lists'],
	['|', 'lists'],
	[']', 'lists'],
	['!', 'cut'],
	['\\+', 'negation'],
	[';', 'disjunction'],
	['->', 'conditional'],
	['=', 'equality'],
	['<', 'arithmetic'],
	['>', 'arithmetic'],
	['+', 'arithmetic'],
	['-', 'arithmetic'],
	['*', 'arithmetic'],
	['/', 'arithmetic'],
	['"', 'strings'],
];
const OUTSIDE_WORDS = new Set(['is', 'not', 'fail', 'true', 'call', 'findall', 'assert', 'asserta', 'assertz', 'retract', 'write', 'nl']);

/** @param {string} text @returns {Token[]} */
function tokenize(text) {
	/** @type {Token[]} */
	const tokens = [];
	let i = 0;
	while (i < text.length) {
		const char = text[i];
		if (/\s/.test(char)) {
			i++;
			continue;
		}
		if (char === '%') {
			while (i < text.length && text[i] !== '\n') i++;
			continue;
		}
		if (text.startsWith(':-', i) || text.startsWith('?-', i)) {
			tokens.push({ kind: /** @type {':-' | '?-'} */ (text.slice(i, i + 2)), position: i });
			i += 2;
			continue;
		}
		if ('(),.'.includes(char)) {
			tokens.push({ kind: /** @type {'(' | ')' | ',' | '.'} */ (char), position: i });
			i++;
			continue;
		}
		const word = /^[A-Za-z_0-9][A-Za-z_0-9]*/.exec(text.slice(i));
		if (word) {
			const name = word[0];
			if (/^\d/.test(name) && !/^\d+$/.test(name)) throw new PrologError('syntax', i, { text: name });
			tokens.push({ kind: /^[A-Z_]/.test(name) ? 'var' : 'name', text: name, position: i });
			i += name.length;
			continue;
		}
		if (char === "'") {
			const end = text.indexOf("'", i + 1);
			if (end < 0) throw new PrologError('syntax', i, { text: "'" });
			tokens.push({ kind: 'name', text: text.slice(i, end + 1), position: i });
			i = end + 1;
			continue;
		}
		const outside = OUTSIDE.find(([symbol]) => text.startsWith(symbol, i));
		if (outside) throw new PrologError('outside', i, { text: outside[0], what: outside[1] });
		throw new PrologError('syntax', i, { text: char });
	}
	return tokens;
}

/** Lector de una lista de tokens. */
class Reader {
	/** @param {Token[]} tokens @param {number} end */
	constructor(tokens, end) {
		this.tokens = tokens;
		this.index = 0;
		this.end = end;
	}

	peek() {
		return this.tokens[this.index];
	}

	position() {
		return this.peek()?.position ?? this.end;
	}

	/** @param {Token['kind']} kind */
	accept(kind) {
		if (this.peek()?.kind !== kind) return false;
		this.index++;
		return true;
	}

	/** @param {Token['kind']} kind */
	expect(kind) {
		if (!this.accept(kind)) throw new PrologError('syntax', this.position(), { expected: kind });
	}

	/** @returns {Term} */
	term() {
		const token = this.peek();
		if (!token || (token.kind !== 'name' && token.kind !== 'var')) throw new PrologError('syntax', this.position(), { expected: 'term' });
		this.index++;
		if (token.kind === 'var') {
			if (this.peek()?.kind === '(') throw new PrologError('syntax', this.position(), { text: token.text });
			return { type: 'var', name: token.text };
		}
		if (OUTSIDE_WORDS.has(token.text)) throw new PrologError('outside', token.position, { text: token.text, what: 'builtins' });
		if (!this.accept('(')) return { type: 'const', name: token.text };
		const args = [this.term()];
		while (this.accept(',')) args.push(this.term());
		this.expect(')');
		return { type: 'fn', name: token.text, args };
	}

	/** Un objetivo: un predicado, con argumentos o sin ellos. @returns {Goal} */
	goal() {
		const position = this.position();
		const token = this.peek();
		if (token?.kind === 'var') throw new PrologError('variable-head', position, { text: token.text });
		if (token?.kind === 'name' && /^(\d|')/.test(token.text)) throw new PrologError('variable-head', position, { text: token.text });
		const term = this.term();
		if (term.type === 'var') throw new PrologError('variable-head', position, { text: term.name });
		return { type: 'pred', name: term.name, args: term.type === 'fn' ? term.args : [] };
	}

	/** Objetivos separados por comas. */
	goals() {
		const goals = [this.goal()];
		while (this.accept(',')) goals.push(this.goal());
		return goals;
	}
}

/**
 * Lee un programa: sus cláusulas, en orden.
 * @param {string} text
 * @returns {Clause[]}
 */
export function parseProgram(text) {
	const reader = new Reader(tokenize(text), text.length);
	/** @type {Clause[]} */
	const clauses = [];
	while (reader.peek()) {
		if (reader.peek()?.kind === ':-' || reader.peek()?.kind === '?-') throw new PrologError('syntax', reader.position(), { expected: 'term' });
		const head = reader.goal();
		const body = reader.accept(':-') ? reader.goals() : [];
		reader.expect('.');
		clauses.push({ head, body });
	}
	return clauses;
}

/**
 * Lee una consulta: `?- objetivo, objetivo.` (el `?-` y el punto son opcionales).
 * @param {string} text
 * @returns {Goal[]}
 */
export function parseQuery(text) {
	const reader = new Reader(tokenize(text), text.length);
	if (!reader.peek()) throw new PrologError('empty', 0);
	reader.accept('?-');
	const goals = reader.goals();
	reader.accept('.');
	if (reader.peek()) throw new PrologError('syntax', reader.position(), { expected: 'end' });
	return goals;
}

// ── Escritura ────────────────────────────────────────────────────────────────────────────────────

/** @param {Term} term @returns {string} */
export const formatPrologTerm = (term) =>
	term.type === 'fn' ? `${term.name}(${term.args.map(formatPrologTerm).join(', ')})` : term.name;

/** @param {Goal} goal */
export const formatGoal = (goal) => (goal.args.length === 0 ? goal.name : `${goal.name}(${goal.args.map(formatPrologTerm).join(', ')})`);

/** Objetivos separados por comas; la lista vacía es `■` (ya no queda nada por demostrar). */
export const formatGoals = (/** @type {Goal[]} */ goals) => (goals.length === 0 ? '■' : goals.map(formatGoal).join(', '));

/** @param {Clause} clause */
export const formatClause = (clause) =>
	clause.body.length === 0 ? `${formatGoal(clause.head)}.` : `${formatGoal(clause.head)} :- ${formatGoals(clause.body)}.`;

/** Una sustitución como `{X/ana, Y/luis}`. @param {Substitution} substitution */
export const formatBindings = (substitution) =>
	`{${[...substitution].map(([name, term]) => `${name}/${formatPrologTerm(term)}`).join(', ')}}`;

// ── Resolución ───────────────────────────────────────────────────────────────────────────────────

/** @param {Term} term @param {(name: string) => string} rename @returns {Term} */
const renameTerm = (term, rename) =>
	term.type === 'var' ? { type: 'var', name: rename(term.name) } : term.type === 'fn' ? { ...term, args: term.args.map((arg) => renameTerm(arg, rename)) } : term;

/** @param {Goal} goal @param {(name: string) => string} rename @returns {Goal} */
const renameGoal = (goal, rename) => ({ ...goal, args: goal.args.map((arg) => renameTerm(arg, rename)) });

/** @param {Goal} goal @param {Substitution} substitution @returns {Goal} */
const applyGoal = (goal, substitution) => ({ ...goal, args: goal.args.map((arg) => applyTerm(arg, substitution)) });

/** Número en subíndice: 12 → `₁₂`. */
const subscript = (/** @type {number} */ n) => String(n).replace(/\d/g, (digit) => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);

/** Compone dos sustituciones: primero `first`, después `second`. */
function compose(/** @type {Substitution} */ first, /** @type {Substitution} */ second) {
	/** @type {Substitution} */
	const result = new Map([...first].map(([name, term]) => [name, applyTerm(term, second)]));
	for (const [name, term] of second) if (!result.has(name)) result.set(name, term);
	for (const [name, term] of result) if (term.type === 'var' && term.name === name) result.delete(name);
	return result;
}

/** Si una cláusula tiene variables (si no, no hace falta renombrarla). @param {Clause} clause */
export const clauseHasVariables = (clause) => goalVariables([clause.head, ...clause.body]).length > 0 || JSON.stringify(clause).includes('"name":"_"');

/** Variables de unos objetivos, en orden de aparición y sin repetir (sin las que empiezan por `_`). */
function goalVariables(/** @type {Goal[]} */ goals) {
	/** @type {string[]} */
	const names = [];
	const visit = (/** @type {Term} */ term) => {
		if (term.type === 'var') {
			if (!term.name.startsWith('_') && !names.includes(term.name)) names.push(term.name);
		} else if (term.type === 'fn') term.args.forEach(visit);
	};
	goals.forEach((goal) => goal.args.forEach(visit));
	return names;
}

/**
 * Los valores de las variables de la consulta en una respuesta, como los da Prolog: si una se queda
 * igual a una variable interna (`X₂`), se escribe con el nombre de la primera de la consulta que vale
 * eso (`{X/Y}` en vez de `{X/X₂, Y/X₂}`); las internas que quedan sueltas se llaman `_A`, `_B`…
 * @param {string[]} variables
 * @param {Substitution} substitution
 * @returns {Substitution}
 */
function answerBindings(variables, substitution) {
	const values = variables.map((name) => /** @type {[string, Term]} */ ([name, applyTerm({ type: 'var', name }, substitution)]));
	/** @type {Map<string, string>} */
	const names = new Map();
	for (const [name, value] of values) {
		if (value.type === 'var' && !variables.includes(value.name) && !names.has(value.name)) names.set(value.name, name);
	}
	let free = 0;
	const rename = (/** @type {string} */ name) => {
		if (variables.includes(name)) return name;
		if (!names.has(name)) names.set(name, `_${String.fromCharCode(65 + (free++ % 26))}`);
		return /** @type {string} */ (names.get(name));
	};
	/** @type {Substitution} */
	const bindings = new Map();
	for (const [name, value] of values) {
		const shown = renameTerm(value, rename);
		if (!(shown.type === 'var' && shown.name === name)) bindings.set(name, shown);
	}
	return bindings;
}

/**
 * @typedef {{ type: 'step'; goals: Goal[]; clause: number; renamed: Clause; unifier: Substitution; result: Goal[]; depth: number }
 *   | { type: 'fail'; goals: Goal[]; depth: number }
 *   | { type: 'answer'; bindings: Substitution; depth: number }} TraceStep
 * `step`: el primer objetivo se resuelve con la cláusula `clause` (desde 0), renombrada, con ese
 * unificador, y quedan los objetivos `result`. `fail`: ninguna cláusula unifica con el primer
 * objetivo, así que se vuelve atrás. `answer`: no quedan objetivos; la respuesta son esos valores.
 */

/**
 * @typedef {object} Solution
 * @property {Substitution[]} answers Valores de las variables de la consulta en cada respuesta, en orden.
 * @property {TraceStep[]} trace
 * @property {boolean} complete Si ha explorado todo (false si se ha cortado por el límite).
 */

/**
 * Responde una consulta con un programa, como Prolog.
 * @param {Clause[]} program
 * @param {Goal[]} query
 * @param {{ maxSteps?: number; maxAnswers?: number }} [options] Límites, para que una recursión
 * sin fin no cuelgue la página.
 * @returns {Solution}
 *
 * Una consulta sin variables solo pregunta "¿sí o no?": se para en el primer "sí".
 */
export function solve(program, query, { maxSteps = 2000, maxAnswers = 50 } = {}) {
	const variables = goalVariables(query);
	const yesNo = variables.length === 0;
	/** @type {Substitution[]} */
	const answers = [];
	/** @type {TraceStep[]} */
	const trace = [];
	let renames = 0;
	let anonymous = 0;
	let steps = 0;
	let complete = true;

	/**
	 * @param {Goal[]} goals
	 * @param {Substitution} substitution Lo unificado hasta aquí (para dar la respuesta).
	 * @param {number} depth
	 * @returns {boolean} false si hay que parar (límite).
	 */
	const search = (goals, substitution, depth) => {
		if (goals.length === 0) {
			const bindings = answerBindings(variables, substitution);
			answers.push(bindings);
			trace.push({ type: 'answer', bindings, depth });
			if (yesNo) return false;
			if (answers.length < maxAnswers) return true;
			complete = false; // Puede haber más respuestas.
			return false;
		}
		const [first, ...rest] = goals;
		let matched = false;
		for (let index = 0; index < program.length; index++) {
			const clause = program[index];
			if (clause.head.name !== first.name || clause.head.args.length !== first.args.length) continue;
			if (++steps > maxSteps) {
				complete = false;
				return false;
			}
			// Cada uso de una cláusula con variables lleva variables nuevas: `X` pasa a `X₁`, `X₂`… (con
			// subíndices, que no se pueden escribir, para no chocar con las de la consulta). Cada `_`
			// es distinta. Los números solo cuentan los usos que salen bien, para que vayan seguidos.
			const suffix = subscript(renames + 1);
			const anonymousBefore = anonymous;
			const rename = (/** @type {string} */ name) => (name === '_' ? `_${subscript(++anonymous)}` : `${name}${suffix}`);
			const renamed = { head: renameGoal(clause.head, rename), body: clause.body.map((goal) => renameGoal(goal, rename)) };
			const unifier = unify(first, renamed.head);
			if (!unifier) {
				anonymous = anonymousBefore;
				continue;
			}
			if (clauseHasVariables(clause)) renames++;
			matched = true;
			const result = [...renamed.body, ...rest].map((goal) => applyGoal(goal, unifier));
			trace.push({ type: 'step', goals, clause: index, renamed, unifier, result, depth });
			if (!search(result, compose(substitution, unifier), depth + 1)) return false;
		}
		if (!matched) trace.push({ type: 'fail', goals, depth });
		return true;
	};

	// Cada `_` de la consulta es una variable distinta.
	const start = query.map((goal) => renameGoal(goal, (name) => (name === '_' ? `_${subscript(++anonymous)}` : name)));
	search(start, new Map(), 0);
	return { answers, trace, complete };
}

/**
 * Atajo: lee el programa y la consulta y responde.
 * @param {string} program
 * @param {string} query
 */
export function ask(program, query) {
	return solve(parseProgram(program), parseQuery(query));
}

// ── Corrección de los ejercicios ─────────────────────────────────────────────────────────────────

/**
 * Lee un término suelto (el valor de una variable en una respuesta): `eva`, `s(cero)`.
 * @param {string} text
 * @returns {Term}
 */
export function parseTerm(text) {
	const reader = new Reader(tokenize(text), text.length);
	if (!reader.peek()) throw new PrologError('empty', 0);
	const term = reader.term();
	if (reader.peek()) throw new PrologError('syntax', reader.position(), { expected: 'end' });
	return term;
}

/** Variables de una consulta (las que salen en las respuestas), en orden. @param {string} query */
export const queryVariables = (query) => goalVariables(parseQuery(query));

/**
 * Respuestas de una consulta como textos, para compararlas: por cada respuesta, el valor de cada
 * variable de la consulta (`[['eva'], ['pau']]`). Una consulta sin variables que se cumple da `[[]]`.
 * @param {Solution} solution
 * @param {string[]} variables
 */
const answerTexts = (solution, variables) =>
	solution.answers.map((bindings) => variables.map((name) => formatPrologTerm(bindings.get(name) ?? { type: 'var', name })));

/** Un término escrito por el alumno, normalizado (sin espacios de más); null si no se lee. */
function normalizeTerm(/** @type {string} */ text) {
	try {
		return formatPrologTerm(parseTerm(text));
	} catch {
		return null;
	}
}

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'syntax'; row: number; variable: string }
 *   | { result: 'yes-no'; expected: boolean }
 *   | { result: 'count'; expected: number; given: number }
 *   | { result: 'answer'; row: number }
 *   | { result: 'order' }} QueryCheck
 * `yes-no`: en una consulta sin variables, ha dicho sí y es no (o al revés). `count`: no ha dado
 * tantas respuestas como Prolog. `answer`: la respuesta `row` (desde 0) no es ninguna de las de
 * Prolog. `order`: son las respuestas, pero no en el orden en que salen.
 */

/**
 * Corrige lo que responde Prolog a una consulta.
 * @param {string} program
 * @param {string} query
 * @param {boolean | string[][]} answer En una consulta sin variables, sí (true) o no (false). Con
 * variables, una fila por respuesta con el valor de cada variable, en el orden de `queryVariables`;
 * ninguna fila es "no".
 * @returns {QueryCheck}
 */
export function checkQueryAnswer(program, query, answer) {
	const variables = queryVariables(query);
	const expected = answerTexts(ask(program, query), variables).map((row) => row.join('\u0000'));
	if (variables.length === 0) {
		const yes = expected.length > 0;
		return answer === yes ? { result: 'correct' } : { result: 'yes-no', expected: yes };
	}
	const rows = /** @type {string[][]} */ (Array.isArray(answer) ? answer : []);
	/** @type {string[]} */
	const given = [];
	for (let row = 0; row < rows.length; row++) {
		const values = [];
		for (let column = 0; column < variables.length; column++) {
			const value = normalizeTerm(rows[row][column] ?? '');
			if (value === null) return { result: 'syntax', row, variable: variables[column] };
			values.push(value);
		}
		given.push(values.join('\u0000'));
	}
	const wrong = given.findIndex((row) => !expected.includes(row));
	if (wrong >= 0) return { result: 'answer', row: wrong };
	if (given.length !== expected.length) return { result: 'count', expected: expected.length, given: given.length };
	if (given.some((row, index) => row !== expected[index])) return { result: 'order' };
	return { result: 'correct' };
}

/**
 * Las respuestas de Prolog a una consulta, para enseñarlas como solución.
 * @param {string} program
 * @param {string} query
 * @returns {{ variables: string[]; answers: string[][]; complete: boolean }}
 */
export function queryAnswers(program, query) {
	const variables = queryVariables(query);
	const solution = ask(program, query);
	return { variables, answers: answerTexts(solution, variables), complete: solution.complete };
}

/**
 * @typedef {{ result: 'correct' }
 *   | { result: 'error'; error: PrologError }
 *   | { result: 'loop'; query: string }
 *   | { result: 'different'; query: string; variables: string[]; missing: string[][]; extra: string[][] }} ProgramCheck
 * `loop`: con lo escrito, una consulta no termina. `different`: una consulta no da las mismas
 * respuestas que la solución: las que faltan y las que sobran, con el valor de cada variable (en
 * una consulta sin variables, `[[]]` es "sí").
 */

/**
 * Corrige un programa: con el programa de partida, lo escrito tiene que dar a cada consulta de
 * prueba las mismas respuestas que la solución (sin importar el orden ni las repetidas: hay muchas
 * formas correctas de escribir una regla).
 * @param {string} base Hechos y reglas que da el ejercicio.
 * @param {string} written Lo que escribe el alumno.
 * @param {string} solution Una solución.
 * @param {string[]} tests Consultas de prueba.
 * @returns {ProgramCheck}
 */
export function checkProgram(base, written, solution, tests) {
	/** @type {Clause[]} */
	let program;
	try {
		program = [...parseProgram(base), ...parseProgram(written)];
	} catch (error) {
		if (error instanceof PrologError) return { result: 'error', error };
		throw error;
	}
	const reference = [...parseProgram(base), ...parseProgram(solution)];
	for (const test of tests) {
		const query = parseQuery(test);
		const variables = goalVariables(query);
		const key = (/** @type {string[]} */ row) => row.join('\u0000');
		const mine = solve(program, query);
		if (!mine.complete) return { result: 'loop', query: test };
		const theirs = solve(reference, query);
		const have = new Map(answerTexts(mine, variables).map((row) => [key(row), row]));
		const want = new Map(answerTexts(theirs, variables).map((row) => [key(row), row]));
		const missing = [...want].filter(([id]) => !have.has(id)).map(([, row]) => row);
		const extra = [...have].filter(([id]) => !want.has(id)).map(([, row]) => row);
		if (missing.length > 0 || extra.length > 0) return { result: 'different', query: test, variables, missing, extra };
	}
	return { result: 'correct' };
}
