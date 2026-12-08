---
title: 'Topic 9. Skolem normal form'
description: Summary of topic 9 of Logic for revision.
sidebar:
  label: '9. Skolem normal form'
  order: 9
---

## Forms

- [[forma-normal-prenexa|Prenex]]: all quantifiers in front (prefix) and a quantifier-free
  formula behind (matrix). To move a quantifier out, its variable must be unique.
- [[forma-normal-de-skolem|SNF]]: prenex, prefix with `∀` only and matrix in CNF.
- The SNF is **not** equivalent, but it preserves inconsistency (what resolution needs).

## Skolemisation

- [[eskolemizacion|Skolemisation]]: remove the `∃`.
  - With no `∀` whose scope contains it: new constant. `∃x P(x)` → `P(a)`.
  - Inside the scope of `∀x₁ … ∀xₙ`: new [[funcion-de-skolem|function]] `f(x₁, …, xₙ)`.
    `∀x ∃y M(x, y)` → `∀x M(x, f(x))`.
- Only the `∀` whose scope contains the `∃` count: `∃x ∀y ∃z P(x, y, z)` →
  `∀y P(a, y, f(y))`.
- Each `∃` uses a new constant or function.

## Steps (in order)

1. No free variables.
2. Rename repeated variables.
3. Remove `→` and `↔`.
4. Negations down to the predicates (De Morgan, also with quantifiers).
5. Skolemise.
6. `∀` to the front.
7. Matrix in CNF.

- Skolemising before step 4 is a mistake: `¬∃x P(x)` is `∀x ¬P(x)`, not `¬P(a)`.
