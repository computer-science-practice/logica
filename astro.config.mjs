// @ts-check
import { defineSubject } from '@computer-science-practice/toolkit';
import { proofsIntegration } from './src/markdown/proofs.js';

export default defineSubject({
	slug: 'logica',
	headerControls: './src/components/HeaderControls.astro',
	exerciseTypes: {
		formalizacion: './src/components/exercises/Formalization.astro',
		tabla: './src/components/exercises/TruthTable.astro',
		contraejemplo: './src/components/exercises/Counterexample.astro',
		deduccion: './src/components/exercises/Deduction.astro',
		forma: './src/components/exercises/NormalForm.astro',
		resolucion: './src/components/exercises/Resolution.astro',
		unificacion: './src/components/exercises/Unification.astro',
		modelo: './src/components/exercises/Model.astro',
		arbol: './src/components/exercises/Tableau.astro',
		consulta: './src/components/exercises/PrologQuery.astro',
		programa: './src/components/exercises/PrologProgram.astro',
	},
	// Árboles semánticos en los enunciados y en las opciones.
	figures: './src/exercises/figures.js',
	parts: [
		{ label: { es: 'Lógica de enunciados', en: 'Propositional logic' }, topics: [1, 2, 3, 4, 5] },
		{ label: { es: 'Lógica de predicados', en: 'Predicate logic' }, topics: [6, 7, 8, 9, 10] },
		{ label: { es: 'Programación lógica', en: 'Logic programming' }, topics: [11] },
		{ label: { es: 'Ampliación', en: 'Further topics' }, topics: [12] },
	],
	starlight: { customCss: ['./src/styles/logica.css', './src/styles/arbol.css'] },
	// Demostraciones del temario con colores (bloques `deduccion`).
	astro: { integrations: [proofsIntegration()] },
	name: { es: 'Lógica', en: 'Logic' },
	description: {
		es: 'Lógica proposicional y de primer orden: formalización, tablas de verdad, deducción y demostración.',
		en: 'Propositional and first-order logic: formalisation, truth tables, deduction and proof.',
	},
});
