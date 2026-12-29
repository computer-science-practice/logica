import { defineCollection } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { conceptSchema, conceptsLoader } from '@computer-science-practice/toolkit/concepts';
import {
	exerciseSchema,
	exercisesLoader,
	topicSchema,
	topicsLoader,
} from '@computer-science-practice/toolkit/exercises';
import { formalizationExercise } from './exercises/formalization.js';
import { tableauExercise } from './exercises/tableau.js';
import { truthTableExercise } from './exercises/truth-table.js';
import { counterexampleExercise } from './exercises/counterexample.js';
import { deductionExercise } from './exercises/deduction.js';
import { normalFormExercise } from './exercises/normal-form.js';
import { resolutionExercise } from './exercises/resolution.js';
import { unificationExercise } from './exercises/unification.js';
import { modelExercise } from './exercises/model.js';
import { prologProgramExercise, prologQueryExercise } from './exercises/prolog.js';

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	// Textos propios de la interfaz de Lógica (selector del convenio, editor de fórmulas).
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
	// Fichas de concepto: un YAML por concepto en src/content/conceptos/.
	conceptos: defineCollection({ loader: conceptsLoader(), schema: conceptSchema }),
	// Ejercicios: un YAML por ejercicio en src/content/ejercicios/<tema>/.
	// Además de los tipos comunes (test, respuesta corta), los propios de Lógica.
	ejercicios: defineCollection({ loader: exercisesLoader(), schema: exerciseSchema([formalizationExercise, truthTableExercise, counterexampleExercise, deductionExercise, normalFormExercise, resolutionExercise, modelExercise, unificationExercise, prologQueryExercise, prologProgramExercise, tableauExercise]) }),
	// Configuración de cada tema (cuántos ejercicios de cada nivel se sortean): src/content/temas/.
	temas: defineCollection({ loader: topicsLoader(), schema: topicSchema }),
};
