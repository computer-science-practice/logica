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
| Examen final | Diez preguntas al azar de los temas que elijas. |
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

Los cambios entran por pull request: `main` está protegida y solo se une lo que pasa las pruebas,
la compilación y las comprobaciones de la web, que se lanzan solas en cada pull request. Cada unión a
`main` publica la web en GitHub Pages automáticamente.

## Licencia

- **Contenido** (todo lo que hay en `src/content/`: temario, conceptos, resúmenes, ejercicios y
  exámenes): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es) ([texto legal](LICENSE-CONTENT)). Puedes compartirlo y
  adaptarlo citando a Computer Science Practice, sin fines comerciales y con la misma licencia.
- **Código** (el resto): [licencia MIT](LICENSE).
