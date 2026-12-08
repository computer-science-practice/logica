---
title: 'Topic 7. Interpretations and counterexamples'
description: Summary of topic 7 of Logic for revision.
sidebar:
  label: '7. Interpretations'
  order: 7
---

## Interpretation

- [[interpretacion-en-predicados|Interpretation]] `⟨D, Ip, Ic⟩`:
  1. a non-empty domain `D`;
  2. a value T or F for each predicate with each combination of objects (with 2 objects and 2
     gaps, 4 values);
  3. an object for each constant.
- A formula has **infinitely many** interpretations.

## Value of a formula

- [[cuantificadores-en-un-dominio-finito|Finite domain]]: `∀` → conjunction; `∃` → disjunction.
  From the outside in; only the quantified variable changes.
- With `D = {1, 2}`: `∀x ∃y P(x, y)` = `(P(1, 1) ∨ P(1, 2)) ∧ (P(2, 1) ∨ P(2, 2))`.

## Counterexamples

- [[contraejemplo|Counterexample]]: premises T and conclusion F. One is enough to make it invalid.
- Recipe: small domain (1 object, then 2), conclusion F first, then premises T.

| For it to be… | `∀x A(x)` | `∃x A(x)` |
|---|---|---|
| T | all T | some T |
| F | some F | all F |

- Not finding a counterexample does **not** mean it is valid: there are infinitely many
  interpretations. To validate: natural deduction (topic 8) or resolution (topic 10).
