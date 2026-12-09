// @ts-check
/**
 * Demostraciones del temario con colores: un bloque de código con la etiqueta `deduccion` se
 * escribe igual que antes (número, barras │, fórmula, regla y líneas citadas) y al compilar sale
 * con cada subdeducción de su color, en las barras y en su marca H, como en los ejercicios
 * (src/logic/subdeductions.js). El texto no cambia: solo se envuelven las barras y las H, así que
 * la alineación es la misma y lo copiado se lee igual.
 *
 *     ```deduccion
 *     (1) P → Q   P
 *     (2) │ P     H
 *     (3) │ Q     E→ 1, 2
 *     ```
 *
 * Una línea en blanco separa dos subdeducciones seguidas, como hasta ahora; las líneas que no son
 * de demostración se dejan tal cual.
 */
import { fileURLToPath } from 'node:url';
import { subdeductionColors } from '../logic/subdeductions.js';

/** Etiqueta de los bloques de demostración. */
export const PROOF_LANG = 'deduccion';

const LINE = /^(\s*\(\d+\)\s?)((?:\s*│)*)(.*)$/;
/** La regla H: separada de la fórmula por dos espacios o más. */
const HYPOTHESIS = /(\s{2,})(H)(?=\s|$)/;

const escape = (/** @type {string} */ text) =>
	text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * HTML de una demostración, con cada barra y cada H del color de su subdeducción.
 * @param {string} text
 */
export function renderProof(text) {
	const lines = text.replace(/\n+$/, '').split('\n');
	const parsed = lines.map((line) => {
		const match = LINE.exec(line);
		if (!match) return null;
		const [, number, bars, rest] = match;
		return { number, bars, rest, depth: (bars.match(/│/g) ?? []).length, opens: HYPOTHESIS.test(rest) };
	});
	const proofLines = parsed.filter((line) => line !== null);
	const colors = subdeductionColors(proofLines);
	let index = 0;
	const html = lines.map((line, i) => {
		const row = parsed[i];
		if (!row) return escape(line);
		const { bars, hypothesis } = colors[index++];
		let bar = 0;
		const barsHtml = escape(row.bars).replace(/│/g, () => `<span data-hypothesis-color="${bars[bar++]}">│</span>`);
		const rest =
			hypothesis === null
				? escape(row.rest)
				: escape(row.rest).replace(HYPOTHESIS, `$1<span class="logica-proof-h" data-hypothesis-color="${hypothesis}">$2</span>`);
		return `${escape(row.number)}${barsHtml}${rest}`;
	});
	// Cada línea es un elemento de bloque y todo va en una sola línea de HTML: en los .mdx, el HTML se
	// vuelve a leer como Markdown y un salto de línea podría partir el bloque.
	const body = html.map((line) => `<span class="logica-proof-line">${line}</span>`).join('');
	return `<pre class="logica-proof not-content" data-language="${PROOF_LANG}"><code>${body}</code></pre>`;
}

/**
 * Plugin de Sätteri: cambia los bloques `deduccion` por su HTML. En los .mdx se entrega como
 * `raw`, para que se convierta en JSX; en los .md, como nodo `html`.
 */
function satteriProofs() {
	/** @param {{ fileURL: URL | undefined }} factory */
	return ({ fileURL }) => {
		const mdx = Boolean(fileURL && fileURLToPath(fileURL).endsWith('.mdx'));
		return {
			name: 'logica-proofs',
			/**
			 * @param {any} code
			 * @param {any} ctx
			 */
			code(code, ctx) {
				if (code.lang !== PROOF_LANG) return;
				const html = renderProof(code.value);
				ctx.replaceNode(code, mdx ? { raw: html, mdxExpressions: false } : { type: 'html', value: html });
			},
		};
	};
}

/** Integración de Astro que activa las demostraciones con colores en el procesador de Markdown. */
export function proofsIntegration() {
	return {
		name: 'logica-proofs',
		hooks: {
			/** @param {any} options */
			async 'astro:config:setup'({ config, logger }) {
				const { isSatteriProcessor } = await import('@astrojs/markdown-satteri');
				const processor = config.markdown?.processor;
				if (!processor || !isSatteriProcessor(processor)) {
					logger.warn('El procesador de Markdown no es Sätteri: las demostraciones no llevan colores.');
					return;
				}
				processor.options.mdastPlugins.push(satteriProofs());
			},
		},
	};
}
