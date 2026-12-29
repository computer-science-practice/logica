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
| Práctica rápida | Ejercicios al azar de uno en uno, de los temas y niveles que elijas. |
| Examen final | Diez preguntas al azar de los temas que elijas. |
| Recursos | Vídeos, apuntes abiertos y herramientas externas. |
| Referencias | De dónde sale el material, con la bibliografía de la asignatura. |

Todo está en español y en inglés. El español es la versión de referencia.

## Temario

Doce temas en cuatro bloques:

**Lógica de enunciados**

1. [Lenguaje y formalización](https://computer-science-practice.github.io/logica/temario/tema-1/)
2. [Tablas de verdad](https://computer-science-practice.github.io/logica/temario/tema-2/)
3. [Deducción natural](https://computer-science-practice.github.io/logica/temario/tema-3/)
4. [Formas normales](https://computer-science-practice.github.io/logica/temario/tema-4/)
5. [Resolución](https://computer-science-practice.github.io/logica/temario/tema-5/)

**Lógica de predicados**

6. [Lenguaje y formalización de predicados](https://computer-science-practice.github.io/logica/temario/tema-6/)
7. [Interpretaciones y contraejemplos](https://computer-science-practice.github.io/logica/temario/tema-7/)
8. [Deducción natural con cuantificadores](https://computer-science-practice.github.io/logica/temario/tema-8/)
9. [Forma normal de Skolem](https://computer-science-practice.github.io/logica/temario/tema-9/)
10. [Resolución y unificación](https://computer-science-practice.github.io/logica/temario/tema-10/)

**Programación lógica**

11. [Programación lógica](https://computer-science-practice.github.io/logica/temario/tema-11/)

**Ampliación**

12. [Árboles semánticos](https://computer-science-practice.github.io/logica/temario/tema-12/)

## Estructura

```
src/content/docs/        ← páginas en español
src/content/docs/en/     ← las mismas páginas en inglés
astro.config.mjs         ← configuración de la asignatura
```

La configuración común, el encabezado, el pie y el despliegue vienen del repositorio
compartido [toolkit](https://github.com/computer-science-practice/toolkit).

## Despliegue

Los cambios entran por pull request: `main` está protegida y solo se une lo que pasa las pruebas,
la compilación y las comprobaciones de la web, que se lanzan solas en cada pull request. Cada unión a
`main` publica la web en GitHub Pages automáticamente.

## Licencia

- **Contenido** (todo lo que hay en `src/content/`: temario, conceptos, resúmenes, ejercicios y
  exámenes): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es) ([texto legal](LICENSE-CONTENT)). Puedes compartirlo y
  adaptarlo citando a Computer Science Practice, sin fines comerciales y con la misma licencia.
- **Código** (el resto): [licencia MIT](LICENSE).
