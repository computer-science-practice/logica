// @ts-check
/**
 * Colores de las subdeducciones de una demostración: cada una (abierta por su hipótesis, H) tiene
 * un color, que se usa en su barra, su fondo y su marca H. Los colores se turnan para que haya
 * variedad, y una subdeducción nunca tiene el mismo color que ninguna de las que la contienen ni que
 * la que acaba de cerrarse justo antes en su mismo nivel (las dos de una eliminación de la
 * disyunción, por ejemplo). Con más niveles que colores, solo se evitan el de la que la contiene
 * y el de la de al lado.
 *
 * Además da un identificador a cada subdeducción, para saber si la barra de una línea sigue en la
 * siguiente (la misma subdeducción) o se corta (empieza otra).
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
 * @property {number[]} ids Identificador de la subdeducción de cada barra, de fuera adentro.
 */

/**
 * @param {{ depth: number; opens: boolean }[]} rows Nivel de cada línea y si abre una subdeducción.
 * @returns {RowColors[]}
 */
export function subdeductionColors(rows) {
	/** Colores de las subdeducciones abiertas, de fuera adentro. */
	const open = /** @type {number[]} */ ([]);
	/** Identificadores de las subdeducciones abiertas, de fuera adentro. */
	const openIds = /** @type {number[]} */ ([]);
	let lastId = 0;
	/** Color de la última subdeducción cerrada en cada nivel, mientras siga «al lado». */
	const closed = /** @type {(number | undefined)[]} */ ([]);
	let next = 0;

	/** Color nuevo para una subdeducción del nivel `level` (1 = la de fuera). */
	const pick = (/** @type {number} */ level) => {
		const sibling = closed[level - 1];
		const options = [new Set([...open.slice(0, level - 1), sibling]), new Set([open[level - 2], sibling])];
		for (const avoid of options) {
			for (let step = 0; step < COLORS; step++) {
				const color = (next + step) % COLORS;
				if (!avoid.has(color)) {
					next = (color + 1) % COLORS;
					return color;
				}
			}
		}
		return next;
	};
	const push = (/** @type {number} */ color) => {
		open.push(color);
		openIds.push(++lastId);
	};

	return rows.map(({ depth, opens }) => {
		const hypothesis = opens && depth > 0;
		const keep = hypothesis ? depth - 1 : depth;
		while (open.length > keep) {
			closed[open.length - 1] = /** @type {number} */ (open.pop());
			openIds.pop();
		}
		// Solo cuenta como «al lado» la que se cerró en el mismo nivel de esta línea: las más
		// interiores quedan separadas por ella.
		closed.length = Math.min(closed.length, depth);
		// Si el nivel salta (una línea mal sangrada), sus barras también llevan color.
		while (open.length < keep) push(pick(open.length + 1));
		let color = null;
		if (hypothesis) {
			color = pick(depth);
			push(color);
		}
		return { bars: [...open], hypothesis: color, ids: [...openIds] };
	});
}
