---
title: 'Tema 12. Árboles semánticos'
description: Resumen del tema 12 de Lógica para repasar.
sidebar:
  label: '12. Árboles semánticos'
  order: 12
---

## La idea

- [[arbol-semantico|Árbol semántico]]: busca un contraejemplo. Empieza con las **premisas** y la
  **conclusión negada**, todas verdaderas a la vez, y las descompone.
- Todas las ramas cerradas → **válido**. Una rama abierta y completa → **no válido**, y en ella está el
  contraejemplo.

## Las reglas

[[reglas-del-arbol|Reglas de las conectivas]]:

| En la misma rama | Divide la rama en dos |
|---|---|
| `A ∧ B`: `A` y `B` | `A ∨ B`: `A` / `B` |
| `¬(A ∨ B)`: `¬A` y `¬B` | `¬(A ∧ B)`: `¬A` / `¬B` |
| `¬(A → B)`: `A` y `¬B` | `A → B`: `¬A` / `B` |
| | `A ↔ B`: `A` y `B` / `¬A` y `¬B` |
| | `¬(A ↔ B)`: `A` y `¬B` / `¬A` y `B` |

- `¬¬A` es `A`. A los literales no se les aplica nada.
- Lo que sale va en **todas las ramas abiertas** que pasan por la fórmula. Cada fórmula se usa una vez.
- Orden: primero lo que sigue en la misma rama, después lo que cierra enseguida una de las dos.

## Las ramas

- [[rama-cerrada|Cerrada]] (✗): contiene una fórmula y su negación, en el mismo camino.
- [[rama-completa|Abierta y completa]] (○): sin contradicciones y con todas las reglas aplicadas. Basta una.
- Leer el contraejemplo: `P` en la rama → V; `¬P` → F; si no aparece, cualquiera.

## Con qué empieza el árbol

Lo que se quiere saber es cierto si se cierran **todas** las ramas:

- Razonamiento válido: premisas y `¬` conclusión.
- Tautología: `¬A`. Antinomia: `A`.
- `A` y `B` equivalentes: `¬(A ↔ B)`.
- Premisas inconsistentes: las premisas solas.

Unas fórmulas son [[conjunto-satisfacible|satisfacibles]] si queda una rama abierta y completa. Que el
árbol de `A` no se cierre **no** prueba que `A` sea una tautología.

## Los cuantificadores

- `∃x A(x)` y `¬∀x A(x)`: constante **nueva** en la rama, **una vez**.
- `∀x A(x)` y `¬∃x A(x)`: **cualquier** constante de la rama, las veces que haga falta. Si aparece otra
  constante, se aplica también con ella.
- Primero los existenciales, después los universales.
- Rama completa: cada universal, aplicado a todas las constantes. Contraejemplo: el dominio son las
  constantes de la rama.
- Puede **no terminar**, como con `∀x ∃y S(x, y)`. Con predicados no hay ningún método que decida siempre.
