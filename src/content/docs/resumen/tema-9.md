---
title: 'Tema 9. Forma normal de Skolem'
description: Resumen del tema 9 de Lógica para repasar.
sidebar:
  label: '9. Forma normal de Skolem'
  order: 9
---

## Formas

- [[forma-normal-prenexa|Prenexa]]: todos los cuantificadores delante (prefijo) y una fórmula sin
  cuantificadores detrás (matriz). Para sacar un cuantificador, su variable tiene que ser única.
- [[forma-normal-de-skolem|FNS]]: prenexa, prefijo solo con `∀` y matriz en FNC.
- La FNS **no** es equivalente, pero conserva la inconsistencia (lo que necesita la resolución).

## Eskolemización

- [[eskolemizacion|Eskolemización]]: quitar los `∃`.
  - Sin ningún `∀` delante (en cuyo ámbito esté): constante nueva. `∃x P(x)` → `P(a)`.
  - Dentro del ámbito de `∀x₁ … ∀xₙ`: [[funcion-de-skolem|función]] nueva
    `f(x₁, …, xₙ)`. `∀x ∃y M(x, y)` → `∀x M(x, f(x))`.
- Solo cuentan los `∀` en cuyo ámbito está el `∃`: `∃x ∀y ∃z P(x, y, z)` →
  `∀y P(a, y, f(y))`.
- Cada `∃` usa una constante o función nueva.

## Pasos (en orden)

1. Sin variables libres.
2. Renombrar variables repetidas.
3. Quitar `→` y `↔`.
4. Negaciones hasta los predicados (De Morgan, también con cuantificadores).
5. Eskolemizar.
6. `∀` al principio.
7. Matriz en FNC.

- Eskolemizar antes del paso 4 es un error: `¬∃x P(x)` es `∀x ¬P(x)`, no `¬P(a)`.
