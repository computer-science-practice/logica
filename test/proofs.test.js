import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderProof } from '../src/markdown/proofs.js';

const lines = (html) => [...html.matchAll(/<span class="logica-proof-line"([^>]*)>(.*?)<\/span>(?=<span class="logica-proof-line"|<\/code>)/g)];
const text = (html) => html.replace(/<[^>]+>/g, '');

test('el texto de la demostración no cambia: solo se envuelve', () => {
	const proof = '(1) P → Q   P\n(2) │ P     H\n(3) │ Q     E→ 1, 2\n(4) P → Q   I→ 2-3';
	const html = renderProof(proof);
	assert.equal(lines(html).map(([, , line]) => text(line)).join('\n'), proof);
});

test('una barra empieza en su hipótesis y acaba en su última línea', () => {
	const html = renderProof('(1) P → Q   P\n(2) │ P     H\n(3) │ Q     E→ 1, 2\n(4) P → Q   I→ 2-3');
	const [, second, third] = lines(html);
	assert.match(second[2], /data-start(?! data-end)/);
	assert.match(third[2], /data-end/);
	assert.doesNotMatch(third[2], /data-start/);
	assert.match(second[1], /data-hypothesis/);
});

test('por la línea en blanco entre dos hermanas sigue la barra de la que las contiene', () => {
	const html = renderProof(
		['(1) │ P ∨ Q       H', '(2) │ │ P         H', '(3) │ │ P         It 2', '', '(4) │ │ Q         H', '(5) │ │ Q         It 4', '(6) │ P ∨ Q       E∨ 1, 2-3, 4-5'].join('\n'),
	);
	const rows = lines(html);
	const blank = rows[3];
	// Una sola barra (la de fuera), alineada con las demás y sin cortarse.
	assert.equal((blank[2].match(/logica-proof-bar/g) ?? []).length, 1);
	assert.doesNotMatch(blank[2], /data-start|data-end/);
	assert.equal(text(blank[2]), '    │');
	// La de dentro se corta antes del hueco y la siguiente empieza después.
	assert.match(rows[2][2].split('logica-proof-bar').at(-1), /data-end/);
	assert.match(rows[4][2].split('logica-proof-bar').at(-1), /data-start/);
	assert.doesNotMatch(rows[2][2].split('logica-proof-bar')[1], /data-end/);
});

test('entre dos subdeducciones del primer nivel, la línea en blanco queda vacía', () => {
	const html = renderProof('(1) P ∨ Q   P\n(2) │ P     H\n\n(3) │ Q     H\n(4) Q ∨ P   E∨ 1, 2-2, 3-3');
	assert.equal(lines(html)[2][2], '');
});
