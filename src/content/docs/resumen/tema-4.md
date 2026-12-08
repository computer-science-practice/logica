---
title: 'Tema 4. Formas normales'
description: Resumen del tema 4 de Lógica para repasar.
sidebar:
  label: '4. Formas normales'
  order: 4
---

## Álgebra de Boole

- [[algebra-de-boole|Álgebra de Boole]]: `∧`, `∨`, `¬`, `⊤` (siempre V) y `⊥` (siempre F). Cada
  ley tiene dos versiones: cambiar `∧` ↔ `∨` y `⊤` ↔ `⊥`.

| Ley | Con `∧` | Con `∨` |
|---|---|---|
| [[idempotencia\|Idempotencia]] | `A ∧ A ≡ A` | `A ∨ A ≡ A` |
| Conmutatividad | `A ∧ B ≡ B ∧ A` | `A ∨ B ≡ B ∨ A` |
| Asociatividad | `A ∧ (B ∧ C) ≡ (A ∧ B) ∧ C` | `A ∨ (B ∨ C) ≡ (A ∨ B) ∨ C` |
| [[absorcion\|Absorción]] | `A ∧ (A ∨ B) ≡ A` | `A ∨ (A ∧ B) ≡ A` |
| [[distributividad\|Distributividad]] | `A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C)` | `A ∨ (B ∧ C) ≡ (A ∨ B) ∧ (A ∨ C)` |
| Ínfimo | `A ∧ ⊥ ≡ ⊥` | `A ∨ ⊥ ≡ A` |
| Supremo | `A ∧ ⊤ ≡ A` | `A ∨ ⊤ ≡ ⊤` |
| [[complementariedad\|Complementariedad]] | `A ∧ ¬A ≡ ⊥` | `A ∨ ¬A ≡ ⊤` |

- Además: [[leyes-de-morgan|De Morgan]] y [[doble-negacion|doble negación]].
- `A → B ≡ ¬A ∨ B` y `A ↔ B ≡ (¬A ∨ B) ∧ (¬B ∨ A)`.

## Formas normales

- [[literal|Literal]]: átomo o átomo negado.
- [[forma-normal-conjuntiva|FNC]]: conjunción de disyunciones de literales («y» fuera, «o» dentro).
- [[forma-normal-disyuntiva|FND]]: disyunción de conjunciones de literales («o» fuera, «y» dentro).

Pasos para la FNC:

1. Quitar `→` y `↔`.
2. Negaciones hasta los átomos (De Morgan).
3. Quitar dobles negaciones.
4. Distribuir `∨` sobre `∧` (para la FND, `∧` sobre `∨`).
5. Simplificar.

- FND desde la tabla: una conjunción por cada fila con V, unidas con `∨`.

## Usos

- Misma FNC (o FND) → equivalentes. FNC distintas **no** prueban que no lo sean.
- FNC tautológica: cada disyunción tiene un literal y su negación.
- La FNC prepara la resolución (tema 5).
