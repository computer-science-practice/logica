import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import es from '../src/content/i18n/es.json' with { type: 'json' };
import { deleteBefore, formulaFeedback, insertAt } from '../src/scripts/formula-feedback.js';

describe('respuesta del editor', () => {
	test('si se puede leer, muestra cómo se lee', () => {
		const feedback = formulaFeedback('a & b -> c', 'estricto', es);
		assert.equal(feedback.ok, true);
		assert.equal(feedback.reading, 'a ∧ b → c');
	});

	test('con un convenio que permite omitir paréntesis, muestra la lectura completa', () => {
		assert.equal(formulaFeedback('A ∨ B ∧ C', 'habitual', es).reading, 'A ∨ (B ∧ C)');
		assert.equal(formulaFeedback('A ∨ B ∧ C', 'izquierda', es).reading, '(A ∨ B) ∧ C');
		assert.equal(formulaFeedback('A → B → C', 'habitual', es).reading, 'A → (B → C)');
	});

	test('si no, explica el problema con los símbolos de la notación española', () => {
		const feedback = formulaFeedback('A ∧ B | C', 'estricto', es);
		assert.equal(feedback.ok, false);
		assert.match(feedback.message, /∧ y ∨/);
		assert.equal(feedback.position, 6);
		assert.equal(feedback.length, 1);
	});

	test('resalta el símbolo entero aunque tenga varios caracteres', () => {
		const feedback = formulaFeedback('A -> B -> C', 'estricto', es);
		assert.match(feedback.message, /→/);
		assert.equal(feedback.position, 7);
		assert.equal(feedback.length, 2);
	});

	test('todos los errores tienen texto en los dos idiomas', async () => {
		const en = (await import('../src/content/i18n/en.json', { with: { type: 'json' } })).default;
		const codes = ['empty', 'invalid-character', 'unexpected-token', 'unexpected-end', 'unclosed-paren', 'ambiguous-mix', 'ambiguous-chain'];
		for (const code of codes) {
			assert.ok(es[`logica.formula.error.${code}`], `falta es: ${code}`);
			assert.ok(en[`logica.formula.error.${code}`], `falta en: ${code}`);
		}
	});

	test('texto vacío', () => {
		const feedback = formulaFeedback('   ', 'estricto', es);
		assert.equal(feedback.ok, false);
		assert.equal(feedback.empty, true);
	});
});

describe('botones de símbolos', () => {
	test('insertan en el cursor, con espacios alrededor de las conectivas binarias', () => {
		assert.deepEqual(insertAt('AB', 1, 1, '∧'), { text: 'A ∧ B', cursor: 4 });
		assert.deepEqual(insertAt('', 0, 0, '¬'), { text: '¬', cursor: 1 });
		assert.deepEqual(insertAt('A ', 2, 2, '→'), { text: 'A → ', cursor: 4 });
	});

	test('sustituyen la selección', () => {
		assert.deepEqual(insertAt('A & B', 2, 3, '∧'), { text: 'A ∧ B', cursor: 3 });
	});
});

describe('borrar hacia atrás', () => {
	test('quita la última pieza con sus espacios', () => {
		assert.deepEqual(deleteBefore('P ∧ Q', 5, 5), { text: 'P ∧', cursor: 3 });
		assert.deepEqual(deleteBefore('P ∧', 3, 3), { text: 'P', cursor: 1 });
		assert.deepEqual(deleteBefore('P', 1, 1), { text: '', cursor: 0 });
	});
	test('átomos con número y símbolos de teclado enteros', () => {
		assert.deepEqual(deleteBefore('P1 -> Q12', 9, 9), { text: 'P1 ->', cursor: 5 });
		assert.deepEqual(deleteBefore('P1 ->', 5, 5), { text: 'P1', cursor: 2 });
	});
	test('en mitad del texto y con selección', () => {
		assert.deepEqual(deleteBefore('¬P ∧ Q', 2, 2), { text: '¬ ∧ Q', cursor: 1 });
		assert.deepEqual(deleteBefore('P ∧ Q', 1, 5), { text: 'P', cursor: 1 });
	});
	test('vacío', () => assert.deepEqual(deleteBefore('', 0, 0), { text: '', cursor: 0 }));
});

test('con predicados: el cuantificador va pegado a la variable y la coma lleva espacio', async () => {
	const { insertAt, formulaFeedback } = await import('../src/scripts/formula-feedback.js');
	assert.equal(insertAt('P(x) ∧', 6, 6, '∀').text, 'P(x) ∧ ∀');
	assert.equal(insertAt('¬', 1, 1, '∃').text, '¬∃');
	assert.equal(insertAt('P(x', 3, 3, ',').text, 'P(x, ');
	const result = formulaFeedback('forall x P(x)', 'estricto', {}, { predicates: true });
	assert.equal(result.ok && result.reading, '∀x P(x)');
});
