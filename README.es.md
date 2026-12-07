# Lógica

Asignatura de Lógica de **Computer Science Practice**, un proyecto con material de refuerzo
para el Grado en Ingeniería Informática. El contenido sigue los planes de estudio de las
universidades españolas.

Web: https://computer-science-practice.github.io/logica/

## Contenido

| Sección | Qué incluye |
|---|---|
| Temario | Explicación completa de cada tema. |
| Conceptos | Una ficha por concepto: definiciones, leyes, teoremas… |
| Resumen | Versión condensada de cada tema, para repasar. |
| Ejercicios | Ejercicios interactivos ligados a los conceptos que practican. |
| Recursos | Vídeos, apuntes abiertos y herramientas externas. |

Todo está en español y en inglés. El español es la versión de referencia.

## Estructura

```
src/content/docs/        ← páginas en español
src/content/docs/en/     ← las mismas páginas en inglés
astro.config.mjs         ← configuración de la asignatura
```

La configuración común, el encabezado, el pie y el despliegue vienen del repositorio
compartido [toolkit](https://github.com/computer-science-practice/toolkit).

## Trabajar en local

Requiere Node.js 22.23 o posterior.

```sh
npm install
npm run dev       # servidor local con recarga automática
npm run build     # compila la web en dist/
```

## Despliegue

Cada push a `main` compila y publica la web en GitHub Pages automáticamente.
