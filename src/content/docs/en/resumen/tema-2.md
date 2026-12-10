---
title: 'Topic 2. Truth tables'
description: Summary of Logic topic 2 for review.
sidebar:
  label: '2. Truth tables'
  order: 2
---

## Values and connectives

- Each atom is T or F, never both ([[valor-de-verdad|truth value]]). Logic tries every
  possibility.

| `P` | `Q` | `¬P` | `P ∧ Q` | `P ∨ Q` | `P → Q` | `P ↔ Q` |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| T | T | F | T | T | T | T |
| T | F | F | F | T | F | F |
| F | T | T | F | T | T | F |
| F | F | T | F | F | T | T |

- `→` is only F with a T antecedent and an F consequent.

## Tables

- [[interpretacion|Interpretation]]: a value for each atom. With `n` atoms, 2ⁿ (one per row).
- [[tabla-de-verdad|Truth table]]: atoms, parts from the inside out and, at the end, the statement.

| Last column | Name |
|---|---|
| All T | [[tautologia\|Tautology]] |
| All F | [[antinomia\|Contradiction]] |
| Both T and F | [[enunciado-contingente\|Contingent]] |

## Arguments

- [[razonamiento-valido|Valid]]: in every row with **all** premises T, the conclusion is T.
  Written `A₁, …, Aₙ ⊨ B`.
- [[contraejemplo|Counterexample]]: premises T and conclusion F. One is enough to make it invalid.
- Tip: look only at the rows where the conclusion is F.
- [[premisas-inconsistentes|Inconsistent premises]]: never T at once → no counterexample →
  valid, whatever the conclusion.
- Valid is not "true conclusion": it is "if the premises are T, so is the conclusion".

## Equivalence

- [[enunciados-equivalentes|Equivalent]]: same last column in every row (`A ≡ B`). A single
  different row is enough for them not to be.
- `P → Q` ≡ `¬Q → ¬P`, but `P → Q` is not equivalent to `Q → P`.
- `(P ∧ Q) → R` ≡ `P → (Q → R)`, but it is not equivalent to `(P → Q) → R`.
