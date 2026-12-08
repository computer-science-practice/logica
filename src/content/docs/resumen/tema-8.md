---
title: 'Tema 8. Deducción natural con cuantificadores'
description: Resumen del tema 8 de Lógica para repasar.
sidebar:
  label: '8. Deducción con cuantificadores'
  order: 8
---

## Idea

- Las nueve reglas del tema 3 siguen valiendo. Se añaden cuatro: quitar los cuantificadores,
  trabajar como siempre y volver a ponerlos.

## Reglas

| Regla | Esquema | Condición |
|---|---|---|
| [[eliminacion-del-cuantificador-universal\|E∀]] | `∀x A(x) ⊢ A(t)` | `t` cualquier término |
| [[introduccion-del-cuantificador-universal\|I∀]] | `A(u) ⊢ ∀x A(x)` | `u` arbitraria |
| [[eliminacion-del-cuantificador-existencial\|E∃]] | `∃x A(x) ⊢ A(a)` | `a` constante **nueva** |
| [[introduccion-del-cuantificador-existencial\|I∃]] | `A(t) ⊢ ∃x A(x)` | `t` constante o variable libre |

- I∀: `u` no aparece en una hipótesis abierta; se cambian **todas** sus apariciones; la `x` no
  queda capturada.
- Con `∀` y `∃` en las premisas: primero E∃ (constante nueva), después E∀ con esa constante.

## Restricciones adicionales

- No se aplica I∀ sobre `u` si la fórmula tiene una constante de E∃ que dependía de `u` (el `∃`
  estaba dentro del ámbito del `∀`). De `∀x ∃y C(x, y)` **no** sale `∃y ∀x C(x, y)`.
- Las constantes de E∃ no salen de la subdeducción donde se crearon.

## Equivalencias y reglas derivadas

- [[de-morgan-cuantificadores|De Morgan]]: `¬∀x A(x) ⊣⊢ ∃x ¬A(x)` y `¬∃x A(x) ⊣⊢ ∀x ¬A(x)`.
- [[conmutatividad-de-los-cuantificadores|Conmutatividad]]: `∀x ∀y` = `∀y ∀x`; `∃x ∃y` =
  `∃y ∃x`. `∃y ∀x ⊢ ∀x ∃y`, pero no al revés.
- Cambio de nombre: `∀x A(x) ⊣⊢ ∀y A(y)`. `∀x A(x) ⊢ ∃x A(x)`.
- `∀` se reparte sobre `∧`; `∃` se reparte sobre `∨`.
- Solo en un sentido: `∃z (A(z) ∧ B(z)) ⊢ ∃x A(x) ∧ ∃y B(y)` y
  `∀x A(x) ∨ ∀y B(y) ⊢ ∀z (A(z) ∨ B(z))`.
