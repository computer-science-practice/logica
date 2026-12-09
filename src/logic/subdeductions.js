// @ts-check
/**
 * Colores de las subdeducciones de una demostración: cada una (abierta por su hipótesis, H) tiene
 * un color, que se usa en su barra y en su marca H. Los colores se turnan para que haya variedad, y
 * una subdeducción nunca tiene el mismo color que la que la contiene ni que la que acaba de cerrarse
 * justo antes en su mismo nivel (las dos de una eliminación de la disyunción, por ejemplo).
 *
 * Solo dice qué color va en cada sitio (un número de 0 a COLORS - 1); los colores de verdad están en
 * la hoja de estilos de la asignatura (`--logica-hypothesis-<n>`).
 */

/** Cuántos colores hay para las subdeducciones. */
export const COLORS = 4;

/**
 * @typedef {object} RowColors
 * @property {number[]} bars Color de cada barra de la línea, de fuera adentro.
 * @property {number | null} hypothesis Si la línea es una hipótesis, el color de la subdeducción que abre.
 */

/**
 * @param {{ depth: number; opens: boolean }[]} rows Nivel de cada línea y si abre una subdeducción.
 * @returns {RowColors[]}
 */
export function subdeductionColors(rows) {
	/** Colores de las subdeducciones abiertas, de fuera adentro. */
	const open = /** @type {number[]} */ ([]);
	/** Color de la última subdeducción cerrada en cada nivel, mientras siga «al lado». */
	const closed = /** @type {(number | undefined)[]} */ ([]);
	let next = 0;

	/** Color nuevo para una subdeducción del nivel `level` (1 = la de fuera). */
	const pick = (/** @type {number} */ level) => {
		const avoid = new Set([open[level - 2], closed[level - 1]]);
		for (let step = 0; step < COLORS; step++) {
			const color = (next + step) % COLORS;
			if (!avoid.has(color)) {
				next = (color + 1) % COLORS;
				return color;
			}
		}
		return next;
	};

	return rows.map(({ depth, opens }) => {
		const hypothesis = opens && depth > 0;
		const keep = hypothesis ? depth - 1 : depth;
		while (open.length > keep) closed[open.length - 1] = /** @type {number} */ (open.pop());
		// Solo cuenta como «al lado» la que se cerró en el mismo nivel de esta línea: las más
		// interiores quedan separadas por ella.
		closed.length = Math.min(closed.length, depth);
		// Si el nivel salta (una línea mal sangrada), sus barras también llevan color.
		while (open.length < keep) open.push(pick(open.length + 1));
		let color = null;
		if (hypothesis) {
			color = pick(depth);
			open.push(color);
		}
		return { bars: [...open], hypothesis: color };
	});
}
