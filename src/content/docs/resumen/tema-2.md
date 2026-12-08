---
title: 'Tema 2. Tablas de verdad'
description: Resumen del tema 2 de Lógica para repasar.
sidebar:
  label: '2. Tablas de verdad'
  order: 2
---

## Valores y conectivas

- Cada átomo es V o F, nunca las dos cosas ([[valor-de-verdad|valor de verdad]]). La lógica
  prueba todas las posibilidades.

| `P` | `Q` | `¬P` | `P ∧ Q` | `P ∨ Q` | `P → Q` | `P ↔ Q` |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| V | V | F | V | V | V | V |
| V | F | F | F | V | F | F |
| F | V | V | F | V | V | F |
| F | F | V | F | F | V | V |

- `→` solo es F con antecedente V y consecuente F.

## Tablas

- [[interpretacion|Interpretación]]: un valor para cada átomo. Con `n` átomos, 2ⁿ (una por fila).
- [[tabla-de-verdad|Tabla de verdad]]: átomos, partes de dentro afuera y, al final, el enunciado.

| Última columna | Nombre |
|---|---|
| Todo V | [[tautologia\|Tautología]] |
| Todo F | [[antinomia\|Antinomia]] |
| Hay V y F | [[enunciado-contingente\|Contingente]] |

## Razonamientos

- [[razonamiento-valido|Válido]]: en todas las filas con **todas** las premisas V, la
  conclusión es V. Se escribe `A₁, …, Aₙ ⊨ B`.
- [[contraejemplo|Contraejemplo]]: premisas V y conclusión F. Uno basta para que no sea válido.
- Truco: mira solo las filas con la conclusión F.
- [[premisas-inconsistentes|Premisas inconsistentes]]: nunca son V a la vez → no hay
  contraejemplo → válido, sea cual sea la conclusión.
- Válido no es «conclusión verdadera»: es «si las premisas son V, la conclusión también».

## Equivalencia

- [[enunciados-equivalentes|Equivalentes]]: misma última columna en todas las filas (`A ≡ B`).
  Una fila distinta basta para que no lo sean.
- `P → Q` ≡ `¬Q → ¬P`, pero `P → Q` no equivale a `Q → P`.
- `(P ∧ Q) → R` ≡ `P → (Q → R)`, pero no equivale a `(P → Q) → R`.
