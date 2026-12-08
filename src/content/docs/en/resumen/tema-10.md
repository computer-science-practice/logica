---
title: 'Topic 10. Resolution and unification'
description: Summary of topic 10 of Logic for revision.
sidebar:
  label: '10. Resolution and unification'
  order: 10
---

## What changes from topic 5

- SNF instead of CNF. Quantifiers are not written in clauses: the variables are universal.
- To remove two opposite literals with variables, they are first **unified**.

## Substitutions

- [[sustitucion|Substitution]]: `{x/a, y/f(z)}`.
  1. Only variables are replaced (by constants, variables or functions).
  2. Never `x/f(x)`: a variable is not replaced by a function of itself.
  3. All occurrences in the clause are replaced.
  4. It is applied to the copy; the original clause remains available.
- Variables in different clauses are independent (rename if needed).

## Unification

- [[unificacion|Unifiable]]: some substitution makes them identical (the unifier).
- Not unifiable: different predicates, different constants, different functions, `x` against a
  term containing `x`.
- [[algoritmo-de-unificacion|Algorithm]]: list of discrepancies; for each one,
  `variable/term` and apply it to everything left; same functions → unify their arguments.

## Method

- [[resolucion-en-predicados|Resolution in predicate logic]]:
  1. Premises and negated conclusion.
  2. SNF of each one → clauses.
  3. Linear resolution from the set of support, unifying before each step.
  4. ■ → valid.
- It may not terminate (terms `f(f(…))`): with predicates no method always decides.
