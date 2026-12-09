// @ts-check
// Lo que enseñan los componentes de Prolog (tema 11): las respuestas de una consulta, la traza de
// cómo las encuentra y los errores del intérprete, con los textos de la página.

import { clauseHasVariables, formatBindings, formatClause, formatGoal, formatGoals, formatPrologTerm, PrologError } from '../logic/prolog.js';

/** @typedef {import('../logic/prolog.js').TraceStep} TraceStep */
/** @typedef {import('../logic/prolog.js').Solution} Solution */
/** @typedef {Record<string, string>} Messages */

/** Rellena `{clave}` en un texto. */
export const fill = (/** @type {string} */ template, /** @type {Record<string, string | number>} */ values) =>
	template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));

/** Una respuesta como la escribe Prolog: `X = eva, Y = pau`, o «sí». */
export function answerText(/** @type {Map<string, import('../logic/formula.js').Term>} */ bindings, /** @type {Messages} */ messages) {
	if (bindings.size === 0) return messages.yes;
	return [...bindings].map(([name, term]) => `${name} = ${formatPrologTerm(term)}`).join(', ');
}

/** Línea (desde 1) de una posición de un texto. */
const lineOf = (/** @type {string} */ text, /** @type {number} */ position) => text.slice(0, position).split('\n').length;

/**
 * Mensaje de un error del intérprete.
 * @param {unknown} error
 * @param {string} text El texto en el que está el error (para decir en qué línea).
 * @param {Messages} messages
 */
export function errorText(error, text, messages) {
	if (!(error instanceof PrologError)) throw error;
	const line = lineOf(text, error.position);
	const near = text.slice(error.position, error.position + 12).split('\n')[0] || messages.end;
	const what = error.details.what ? messages[`what.${error.details.what}`] : '';
	return fill(messages[`error.${error.code}`], { line, near, text: error.details.text ?? '', what });
}

/**
 * Pinta las respuestas de una consulta en una lista.
 * @param {HTMLElement} list
 * @param {Solution} solution
 * @param {Messages} messages
 */
export function renderAnswers(list, solution, messages) {
	const items = solution.answers.map((bindings) => {
		const item = document.createElement('li');
		item.textContent = answerText(bindings, messages);
		return item;
	});
	if (items.length === 0) {
		const item = document.createElement('li');
		item.textContent = messages.no;
		items.push(item);
	}
	if (!solution.complete) {
		const item = document.createElement('li');
		item.className = 'logica-prolog-cut';
		item.textContent = messages.more;
		items.push(item);
	}
	list.replaceChildren(...items);
}

/**
 * Pinta la traza: cada paso, sangrado según lo hondo que está en la búsqueda.
 * @param {HTMLElement} list Una lista (`<ol>`).
 * @param {TraceStep[]} trace
 * @param {Messages} messages
 */
export function renderTrace(list, trace, messages) {
	const items = trace.map((step) => {
		const item = document.createElement('li');
		item.style.setProperty('--depth', String(step.depth));
		item.dataset.type = step.type;
		const line = (/** @type {string} */ text, /** @type {string} */ className) => {
			const span = document.createElement('span');
			span.className = className;
			span.textContent = text;
			item.append(span);
		};
		if (step.type === 'step') {
			line(fill(messages[clauseHasVariables(step.renamed) ? 'trace.step' : 'trace.stepFact'], { goal: formatGoal(step.goals[0]), n: step.clause + 1 }), 'logica-prolog-trace-title');
			line(formatClause(step.renamed), 'logica-prolog-trace-code');
			line(fill(messages['trace.unifier'], { unifier: formatBindings(step.unifier) }), 'logica-prolog-trace-detail');
			line(fill(messages['trace.left'], { goals: formatGoals(step.result) }), 'logica-prolog-trace-detail');
		} else if (step.type === 'fail') {
			line(fill(messages['trace.fail'], { goal: formatGoal(step.goals[0]) }), 'logica-prolog-trace-title');
		} else {
			line(fill(messages['trace.answer'], { answer: answerText(step.bindings, messages) }), 'logica-prolog-trace-title');
		}
		return item;
	});
	list.replaceChildren(...items);
}

/** Los textos comunes de los componentes de Prolog, para pasarlos a la página. */
export const MESSAGE_KEYS = [
	'yes', 'no', 'end', 'more', 'trace.step', 'trace.stepFact', 'trace.unifier', 'trace.left', 'trace.fail', 'trace.answer',
	'error.syntax', 'error.outside', 'error.variable-head', 'error.empty',
	'what.lists', 'what.cut', 'what.negation', 'what.disjunction', 'what.conditional', 'what.equality',
	'what.arithmetic', 'what.strings', 'what.builtins',
];
