// Las fórmulas del contenido (código en línea en el temario, el resumen, las fichas y los textos de
// los ejercicios) se escriben con el convenio estricto, para que se lean igual con cualquier convenio.
// Las de los campos propios de cada tipo de ejercicio ya se comprueban al compilar (src/exercises).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from '../src/logic/formula.js';

const ROOT = join(import.meta.dirname, '..');
const FOLDERS = ['src/content/docs', 'src/content/conceptos', 'src/content/ejercicios'];

// Ejemplos que muestran a propósito una fórmula que cada convenio lee de una forma.
const AMBIGUOUS_ON_PURPOSE = {
	'src/content/docs/temario/tema-1.mdx': ['P → Q → R', 'P ∧ Q ∨ R', 'P ∨ Q ∧ R'],
	'src/content/docs/en/temario/tema-1.mdx': ['P → Q → R', 'P ∧ Q ∨ R', 'P ∨ Q ∧ R'],
};

const walk = (dir) =>
	readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});

/** ¿Es una fórmula? Lo es si algún convenio la lee, con o sin predicados. */
function formulaOptions(code) {
	for (const predicates of [false, true]) {
		for (const convention of ['habitual', 'izquierda']) {
			try {
				parse(code, convention, { predicates });
				return { predicates };
			} catch {
				// Prueba el siguiente.
			}
		}
	}
	return null;
}

test('las fórmulas del contenido se leen igual con cualquier convenio', () => {
	const problems = [];
	let count = 0;
	for (const path of FOLDERS.flatMap((folder) => walk(join(ROOT, folder)))) {
		if (!/\.(mdx?|ya?ml)$/.test(path)) continue;
		const file = relative(ROOT, path);
		// Los bloques ```deduccion se comprueban en deduction.test.js.
		const text = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
		for (const [, code] of text.matchAll(/`([^`\n]+)`/g)) {
			if (!/[¬∧∨→↔∀∃]/.test(code)) continue;
			const options = formulaOptions(code);
			if (!options) continue;
			count++;
			if (AMBIGUOUS_ON_PURPOSE[file]?.includes(code)) continue;
			try {
				parse(code, 'estricto', options);
			} catch (error) {
				problems.push(`${file}: \`${code}\` (${error.message})`);
			}
		}
	}
	assert.ok(count > 1000, `Se esperaban miles de fórmulas y hay ${count}: ¿ha cambiado el formato?`);
	assert.deepEqual(problems, []);
});
