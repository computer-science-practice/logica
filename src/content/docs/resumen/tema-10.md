---
title: 'Tema 10. Resolución y unificación'
description: Resumen del tema 10 de Lógica para repasar.
sidebar:
  label: '10. Resolución y unificación'
  order: 10
---

## Qué cambia respecto al tema 5

- FNS en lugar de FNC. En las cláusulas no se escriben cuantificadores: las variables son
  universales.
- Para eliminar dos literales contrarios con variables, primero se **unifican**.

## Sustituciones

- [[sustitucion|Sustitución]]: `{x/a, y/f(z)}`.
  1. Solo se sustituyen variables (por constantes, variables o funciones).
  2. Nunca `x/f(x)`: una variable no se cambia por una función de sí misma.
  3. Se cambian todas las apariciones en la cláusula.
  4. Se aplica a la copia; la cláusula original sigue disponible.
- Variables de cláusulas distintas son independientes (renombrar si hace falta).

## Unificación

- [[unificacion|Unificables]]: alguna sustitución las hace idénticas (el unificador).
- No unificables: predicados distintos, constantes distintas, funciones distintas, `x` frente a
  un término que contiene `x`.
- [[algoritmo-de-unificacion|Algoritmo]]: lista de discrepancias; para cada una,
  `variable/término` y aplicarlo a todo lo que queda; funciones iguales → unificar sus argumentos.

## Método

- [[resolucion-en-predicados|Resolución en predicados]]:
  1. Premisas y conclusión negada.
  2. FNS de cada una → cláusulas.
  3. Resolución lineal desde el conjunto de apoyo, unificando antes de cada paso.
  4. ■ → válido.
- Puede no terminar (términos `f(f(…))`): con predicados no hay método que decida siempre.
