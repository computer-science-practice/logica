import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { format } from '../src/logic/formula.js';
import { gradeTable, tableLayout, tableProblem } from '../src/logic/truth-table.js';

describe('tabla de un ejercicio', () => {
	test('solo la columna final', () => {
		const layout = tableLayout('P → Q', 'final');
		assert.deepEqual(layout.atoms, ['P', 'Q']);
		assert.equal(layout.rows.length, 4);
		assert.equal(layout.columns.length, 1);
		assert.deepEqual(layout.columns[0].values, [true, false, true, true]);
		assert.equal(layout.columns[0].fill, true);
	});

	test('con pasos dados, solo se rellena la final', () => {
		const layout = tableLayout('(P ∨ Q) → ¬R', 'pasos');
		assert.deepEqual(layout.columns.map((column) => format(column.formula, 'estricto')), ['P ∨ Q', '¬R', 'P ∨ Q → ¬R']);
		assert.deepEqual(layout.columns.map((column) => column.fill), [false, false, true]);
		assert.equal(layout.rows.length, 8);
	});

	test('con todas, se rellenan todas', () => {
		const layout = tableLayout('¬P ∧ Q', 'todas');
		assert.deepEqual(layout.columns.map((column) => column.fill), [true, true]);
	});
});

describe('corrección de una tabla', () => {
	test('todo bien', () => {
		assert.deepEqual(gradeTable([[true, false]], [[true, false]]), { marks: [[true, true]], correct: true, score: 1 });
	});

	test('casillas vacías y erróneas cuentan como fallos', () => {
		const result = gradeTable([[true, null], [false, false]], [[true, false], [false, true]]);
		assert.deepEqual(result.marks, [[true, false], [true, false]]);
		assert.equal(result.correct, false);
		assert.equal(result.score, 0.5);
	});
});

describe('problemas de la fórmula', () => {
	test('sin problemas', () => assert.equal(tableProblem('(P ∧ Q) → R'), null));
	test('ambigua entre convenios', () => assert.match(tableProblem('P ∧ Q ∨ R'), /convenios/));
	test('demasiados átomos', () => assert.match(tableProblem('((P ∧ Q) ∧ (R ∧ S)) ∧ T'), /32 filas/));
});
