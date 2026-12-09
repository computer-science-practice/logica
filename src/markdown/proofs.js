// @ts-check
/**
 * Demostraciones del temario con colores: un bloque de código con la etiqueta `deduccion` se
 * escribe igual que antes (número, barras │, fórmula, regla y líneas citadas) y al compilar sale
 * con cada subdeducción de su color, como en los ejercicios (src/logic/subdeductions.js): una barra
 * continua mientras dura, un fondo suave y una línea bajo su hipótesis, con la H de su color. El
 * texto no cambia: solo se envuelven las barras y las H, así que la alineación es la misma y lo
 * copiado se lee igual.
 *
 *     ```deduccion
 *     (1) P → Q   P
 *     (2) │ P     H
 *     (3) │ Q     E→ 1, 2
 *     ```
 *
 * Una línea en blanco separa dos subdeducciones seguidas, como hasta ahora: por ella siguen las
 * barras de las subdeducciones que las contienen. Las demás líneas que no son de demostración se
 * dejan tal cual.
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
	const proofLines = /** @type {NonNullable<(typeof parsed)[number]>[]} */ (parsed.filter((line) => line !== null));
	const colors = subdeductionColors(proofLines);
	/** Índice, entre las líneas de demostración, de cada línea del bloque (o el de la anterior). */
	const proofIndex = [];
	let count = -1;
	for (const row of parsed) proofIndex.push(row ? ++count : count);

	/**
	 * Barras de una línea: cada una del color de su subdeducción, marcada si empieza o acaba aquí.
	 * @param {string} barsText El texto de las barras (`" │ │"`), del que se toma la alineación.
	 * @param {number} levels Cuántas barras se pintan.
	 * @param {number} at Índice de la línea de demostración de la que salen los colores.
	 * @param {number[]} before Identificadores de la línea anterior.
	 * @param {number[]} after Identificadores de la línea siguiente.
	 */
	const barsHtml = (barsText, levels, at, before, after) => {
		const { bars, ids } = colors[at];
		const pieces = barsText.split('│');
		let html = '';
		for (let level = 0; level < levels; level++) {
			const start = before[level] !== ids[level] ? ' data-start' : '';
			const end = after[level] !== ids[level] ? ' data-end' : '';
			html += `${escape(pieces[level])}<span class="logica-proof-bar" data-hypothesis-color="${bars[level]}"${start}${end}>│</span>`;
		}
		return html;
	};
	/** Columna (en caracteres) de la barra número `level` (desde 1) de una línea. */
	const column = (/** @type {string} */ number, /** @type {string} */ barsText, /** @type {number} */ level) =>
		number.length + barsText.split('│').slice(0, level).join('│').length;

	const html = lines.map((line, i) => {
		const row = parsed[i];
		const at = proofIndex[i];
		if (!row) {
			// Una línea en blanco dentro de la demostración: siguen las barras comunes a las líneas
			// de antes y de después (las de las subdeducciones que siguen abiertas).
			const next = parsed.slice(i + 1).find((other) => other !== null);
			if (line.trim() !== '' || at < 0 || !next) return { html: escape(line), attributes: '' };
			const previous = colors[at].ids;
			const following = colors[at + 1].ids;
			let common = 0;
			while (common < previous.length && previous[common] === following[common]) common++;
			if (common === 0) return { html: '', attributes: '' };
			const tint = colors[at].bars[common - 1];
			return {
				html: ' '.repeat(next.number.length) + barsHtml(next.bars, common, at, previous, previous),
				attributes: ` data-tint="${tint}" style="--tint-from: ${column(next.number, next.bars, common)}ch"`,
			};
		}
		const { bars, ids, hypothesis } = colors[at];
		const before = at > 0 ? colors[at - 1].ids : [];
		const nextRow = parsed.slice(i + 1).findIndex((other) => other !== null);
		const after = nextRow >= 0 && parsed[i + 1] !== null ? colors[at + 1].ids : nextRow >= 0 ? colors[at].ids.slice(0, sharedWithNext(at)) : [];
		const rest =
			hypothesis === null
				? escape(row.rest)
				: escape(row.rest).replace(HYPOTHESIS, `$1<span class="logica-proof-h" data-hypothesis-color="${hypothesis}">$2</span>`);
		const attributes =
			bars.length === 0
				? ''
				: ` data-tint="${bars.at(-1)}"${hypothesis === null ? '' : ' data-hypothesis'} style="--tint-from: ${column(row.number, row.bars, bars.length)}ch"`;
		return { html: `${escape(row.number)}${barsHtml(row.bars, bars.length, at, before, after)}${rest}`, attributes };
	});

	/** Cuántas barras de la línea `at` siguen tras una línea en blanco hasta la siguiente. */
	function sharedWithNext(/** @type {number} */ at) {
		const current = colors[at].ids;
		const following = colors[at + 1]?.ids ?? [];
		let common = 0;
		while (common < current.length && current[common] === following[common]) common++;
		return common;
	}

	// Cada línea es un elemento de bloque y todo va en una sola línea de HTML: en los .mdx, el HTML se
	// vuelve a leer como Markdown y un salto de línea podría partir el bloque.
	const body = html.map(({ html: line, attributes }) => `<span class="logica-proof-line"${attributes}>${line}</span>`).join('');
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
