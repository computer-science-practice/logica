import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ask, formatBindings, formatClause, formatGoals, formatPrologTerm, parseProgram, parseQuery, PrologError } from '../src/logic/prolog.js';

const FAMILY = `
% Hechos
padre(juan, luis).
padre(luis, eva).
madre(marta, luis).
madre(ana, pau).
padre(luis, pau).

% Reglas
progenitor(X, Y) :- padre(X, Y).
progenitor(X, Y) :- madre(X, Y).
abuelo(X, Y) :- progenitor(Z, Y), padre(X, Z).
`;

const answers = (program, query) => ask(program, query).answers.map(formatBindings);

test('lee hechos, reglas y comentarios, y los vuelve a escribir', () => {
	const clauses = parseProgram(FAMILY);
	assert.equal(clauses.length, 8);
	assert.equal(formatClause(clauses[0]), 'padre(juan, luis).');
	assert.equal(formatClause(clauses[7]), 'abuelo(X, Y) :- progenitor(Z, Y), padre(X, Z).');
	assert.equal(formatGoals(parseQuery('?- abuelo(X, eva), padre(X, Y).')), 'abuelo(X, eva), padre(X, Y)');
	assert.equal(formatGoals(parseQuery('llueve')), 'llueve');
});

test('consultas sin variables: sí o no', () => {
	assert.deepEqual(answers(FAMILY, 'padre(juan, luis)'), ['{}']);
	assert.deepEqual(answers(FAMILY, 'padre(luis, juan)'), []);
	assert.deepEqual(answers(FAMILY, 'abuelo(juan, eva)'), ['{}']);
});

test('las respuestas salen en el orden de Prolog, con vuelta atrás', () => {
	assert.deepEqual(answers(FAMILY, 'progenitor(luis, Y)'), ['{Y/eva}', '{Y/pau}']);
	assert.deepEqual(answers(FAMILY, 'progenitor(P, pau)'), ['{P/luis}', '{P/ana}']);
	assert.deepEqual(answers(FAMILY, 'abuelo(A, N)'), ['{A/juan, N/eva}', '{A/juan, N/pau}']);
});

test('la traza: cada paso resuelve el primer objetivo con una cláusula renombrada', () => {
	const { trace } = ask(FAMILY, 'abuelo(juan, eva)');
	const first = trace[0];
	assert.equal(first.type, 'step');
	assert.equal(first.clause, 7);
	assert.equal(formatClause(first.renamed), 'abuelo(X₁, Y₁) :- progenitor(Z₁, Y₁), padre(X₁, Z₁).');
	assert.equal(formatBindings(first.unifier), '{X₁/juan, Y₁/eva}');
	assert.equal(formatGoals(first.result), 'progenitor(Z₁, eva), padre(juan, Z₁)');
	assert.ok(trace.some((step) => step.type === 'answer'));
	assert.ok(trace.every((step) => step.type !== 'step' || step.goals.length > 0));
});

test('cuando ninguna cláusula sirve, la traza lo dice y se vuelve atrás', () => {
	const { trace, answers: found } = ask('p(a).\np(b).\nq(b).\nr(X) :- p(X), q(X).', 'r(X)');
	assert.deepEqual(found.map(formatBindings), ['{X/b}']);
	const fail = trace.find((step) => step.type === 'fail');
	assert.equal(formatGoals(fail.goals), 'q(a)');
});

test('las variables de la consulta no chocan con las de las cláusulas', () => {
	assert.deepEqual(answers('igual(X, X).', 'igual(X1, b)'), ['{X1/b}']);
	assert.deepEqual(answers('par(X, Y) :- igual(X, Y).\nigual(X, X).', 'par(Y, X)'), ['{X/Y}']);
	assert.deepEqual(answers('p(f(X)).', 'p(Q)'), ['{Q/f(_A)}']);
});

test('la variable anónima: cada _ es distinta y no sale en la respuesta', () => {
	assert.deepEqual(answers('p(a, b).', 'p(_, _)'), ['{}']);
	assert.deepEqual(answers('tiene_hijo(X) :- padre(X, _).\npadre(luis, eva).', 'tiene_hijo(Q)'), ['{Q/luis}']);
});

test('términos compuestos y recursión', () => {
	const program = 'nat(cero).\nnat(s(X)) :- nat(X).\nsuma(cero, Y, Y).\nsuma(s(X), Y, s(Z)) :- suma(X, Y, Z).';
	assert.deepEqual(answers(program, 'suma(s(cero), s(s(cero)), R)'), ['{R/s(s(s(cero)))}']);
	assert.deepEqual(answers(program, 'suma(A, B, s(cero))'), ['{A/cero, B/s(cero)}', '{A/s(cero), B/cero}']);
});

test('una recursión sin fin se corta y lo dice', () => {
	const loop = ask('p(X) :- p(X).', 'p(a)');
	assert.equal(loop.complete, false);
	assert.deepEqual(loop.answers, []);
	const many = ask('nat(cero).\nnat(s(X)) :- nat(X).', 'nat(N)');
	assert.equal(many.complete, false);
	assert.equal(many.answers.length, 50);
});

test('lo que no entra en el tema da un error claro', () => {
	const outside = (program, query = 'p(X)') => {
		try {
			ask(program, query);
		} catch (error) {
			assert.ok(error instanceof PrologError);
			return [error.code, error.details.what];
		}
		return null;
	};
	assert.deepEqual(outside('p([a, b]).'), ['outside', 'lists']);
	assert.deepEqual(outside('p(X) :- !.'), ['outside', 'cut']);
	assert.deepEqual(outside('p(X) :- \\+ q(X).'), ['outside', 'negation']);
	assert.deepEqual(outside('p(X) :- q(X) ; r(X).'), ['outside', 'disjunction']);
	assert.deepEqual(outside('p(X) :- X is 1 + 2.'), ['outside', 'arithmetic']);
	assert.deepEqual(outside('p(X) :- write(X).'), ['outside', 'builtins']);
	assert.deepEqual(outside('p(X) :- X = a.'), ['outside', 'equality']);
});

test('errores de escritura, con la posición', () => {
	const error = (program, query = 'p') => {
		try {
			ask(program, query);
		} catch (caught) {
			return [caught.code, caught.position];
		}
		return null;
	};
	assert.deepEqual(error('p(a)'), ['syntax', 4]);
	assert.deepEqual(error('p(a.'), ['syntax', 3]);
	assert.deepEqual(error('X :- p.'), ['variable-head', 0]);
	assert.deepEqual(error('p.', ''), ['empty', 0]);
	assert.deepEqual(error('p.', 'p q'), ['syntax', 2]);
});

import { checkProgram, checkQueryAnswer, parseTerm, queryAnswers } from '../src/logic/prolog.js';

test('corregir lo que responde Prolog: sí o no', () => {
	assert.deepEqual(checkQueryAnswer(FAMILY, 'abuelo(juan, eva)', true), { result: 'correct' });
	assert.deepEqual(checkQueryAnswer(FAMILY, 'abuelo(eva, juan)', true), { result: 'yes-no', expected: false });
});

test('corregir lo que responde Prolog: las respuestas, en orden', () => {
	const query = 'progenitor(luis, H)';
	assert.deepEqual(checkQueryAnswer(FAMILY, query, [['eva'], ['pau']]), { result: 'correct' });
	assert.deepEqual(checkQueryAnswer(FAMILY, query, [['pau'], ['eva']]), { result: 'order' });
	assert.deepEqual(checkQueryAnswer(FAMILY, query, [['eva']]), { result: 'count', expected: 2, given: 1 });
	assert.deepEqual(checkQueryAnswer(FAMILY, query, [['eva'], ['juan']]), { result: 'answer', row: 1 });
	assert.deepEqual(checkQueryAnswer(FAMILY, query, []), { result: 'count', expected: 2, given: 0 });
	assert.deepEqual(checkQueryAnswer(FAMILY, query, [['eva'], ['p(']]), { result: 'syntax', row: 1, variable: 'H' });
	assert.deepEqual(checkQueryAnswer(FAMILY, 'padre(eva, X)', []), { result: 'correct' });
	assert.deepEqual(checkQueryAnswer('suma(cero, Y, Y).', 'suma(cero, s(cero), R)', [[' s( cero ) ']]), { result: 'correct' });
});

test('las respuestas de una consulta, para la solución', () => {
	assert.deepEqual(queryAnswers(FAMILY, 'abuelo(A, N)'), { variables: ['A', 'N'], answers: [['juan', 'eva'], ['juan', 'pau']], complete: true });
	assert.equal(formatPrologTerm(parseTerm('f(a,  g(X))')), 'f(a, g(X))');
});

test('corregir un programa: vale cualquier forma de escribir la regla', () => {
	const base = 'padre(juan, luis).\npadre(juan, marta).\nmadre(rosa, luis).\nmadre(rosa, marta).';
	const solution = 'hermanos(X, Y) :- padre(P, X), padre(P, Y).';
	const tests = ['hermanos(luis, marta)', 'hermanos(luis, Y)', 'hermanos(X, Y)'];
	assert.deepEqual(checkProgram(base, solution, solution, tests), { result: 'correct' });
	// Con la madre, en vez del padre: mismas respuestas (aunque repetidas u en otro orden).
	assert.deepEqual(checkProgram(base, 'hermanos(A, B) :- madre(M, A), madre(M, B).', solution, tests), { result: 'correct' });
	const wrong = checkProgram(base, 'hermanos(X, Y) :- padre(X, Y).', solution, tests);
	assert.equal(wrong.result, 'different');
	assert.equal(wrong.query, 'hermanos(luis, marta)');
	assert.deepEqual(wrong.missing, [[]]);
	assert.deepEqual(checkProgram(base, 'hermanos(X, X) :- padre(_, X).', solution, ['hermanos(luis, Y)']).missing, [['marta']]);
	const loop = checkProgram(base, 'hermanos(X, Y) :- hermanos(Y, X).', solution, tests);
	assert.deepEqual(loop, { result: 'loop', query: 'hermanos(luis, marta)' });
	const error = checkProgram(base, 'hermanos(X, Y) :- padre(P, X)', solution, tests);
	assert.equal(error.result, 'error');
});
