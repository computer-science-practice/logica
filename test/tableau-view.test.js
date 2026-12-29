// Dibujo del árbol semántico, lectura de sus pasos y ejercicio de construirlo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { tableauProblem } from '../src/exercises/tableau.js';
import draw from '../src/exercises/figures.js';
import { format } from '../src/logic/formula.js';
import { drawTree, parseStep, treeHtml } from '../src/logic/tableau-view.js';
import { createTree } from '../src/logic/tableau.js';
import { parse } from '../src/logic/formula.js';

const count = (text, piece) => text.split(piece).length - 1;

test('los pasos escritos en una línea se leen', () => {
	const split = parseStep('1: ¬P | Q', false);
	assert.deepEqual(split.ramas.map((side) => side.map((formula) => format(formula, 'estricto'))), [['¬P'], ['Q']]);
	const row = parseStep('3: P(a, b), ¬Q(a)', true);
	assert.deepEqual(row.ramas.map((side) => side.length), [2]);
	assert.deepEqual(parseStep('✗ 5: 2, 5', false), { tipo: 'cierre', hoja: 5, con: [2, 5] });
	assert.throws(() => parseStep('P | Q', false));
});

test('un razonamiento válido se dibuja con todas las ramas cerradas', () => {
	const html = drawTree({ premisas: ['P → Q', 'P'], conclusion: 'Q' }, 'es');
	assert.equal(count(html, 'logica-arbol-cerrada'), 2);
	assert.equal(count(html, 'logica-arbol-abierta'), 0);
	assert.equal(count(html, 'premisa'), 2);
	assert.equal(count(html, 'conclusión negada'), 1);
});

test('un árbol a medias no marca las ramas abiertas si no se pide', () => {
	const data = { formulas: ['P ∨ Q', '¬P'], pasos: ['1: P | Q', '✗ 3: 2, 3'] };
	assert.equal(count(drawTree(data, 'en'), 'logica-arbol-abierta'), 1);
	const partial = drawTree({ ...data, marcas: 'cerradas' }, 'en');
	assert.equal(count(partial, 'logica-arbol-abierta'), 0);
	assert.equal(count(partial, 'logica-arbol-cerrada'), 1);
});

test('una rama que se queda a medias no lleva marca', () => {
	const html = drawTree({ formulas: ['P ∨ Q', 'R ∨ S'], pasos: ['1: P | Q'] }, 'es');
	assert.equal(count(html, 'logica-arbol-fin'), 0);
});

test('en el ejercicio, las fórmulas y el final de las ramas son botones', () => {
	const html = treeHtml(createTree([parse('P ∧ Q', 'estricto')]), { lang: 'es', interactive: true });
	assert.equal(count(html, 'data-node='), 1);
	assert.equal(count(html, 'data-close='), 1);
});

test('las figuras dicen dónde está el error', () => {
	assert.throws(() => draw({ otra: 1 }, { lang: 'es', where: 'x.yaml' }), /x\.yaml/);
	assert.throws(() => draw({ arbol: {} }, { lang: 'es', where: 'x.yaml' }), /x\.yaml/);
});

test('el ejercicio exige un árbol que termine y que no sea enorme', () => {
	const base = { premisas: [], predicados: false };
	assert.equal(tableauProblem({ ...base, premisas: ['P → Q'], conclusion: '¬Q → ¬P' }), null);
	assert.ok(tableauProblem(base));
	assert.ok(tableauProblem({ ...base, conclusion: 'P', formulas: ['P'] }));
	assert.match(tableauProblem({ ...base, conclusion: 'P →' }) ?? '', /no se lee/);
	assert.ok(tableauProblem({ ...base, predicados: true, formulas: ['∀x ∃y R(x, y)'] }));
	assert.ok(tableauProblem({ ...base, premisas: ['P ↔ Q', 'Q ↔ R', 'R ↔ S', 'S ↔ T'], conclusion: 'P ↔ T' }));
});
