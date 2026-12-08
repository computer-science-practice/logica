// @ts-check
import { defineSubject } from '@computer-science-practice/toolkit';

export default defineSubject({
	slug: 'logica',
	headerControls: './src/components/HeaderControls.astro',
	exerciseTypes: {
		formalizacion: './src/components/exercises/Formalization.astro',
		tabla: './src/components/exercises/TruthTable.astro',
		contraejemplo: './src/components/exercises/Counterexample.astro',
	},
	starlight: { customCss: ['./src/styles/logica.css'] },
	name: { es: 'Lógica', en: 'Logic' },
	description: {
		es: 'Lógica proposicional y de primer orden: formalización, tablas de verdad, deducción y demostración.',
		en: 'Propositional and first-order logic: formalisation, truth tables, deduction and proof.',
	},
});
