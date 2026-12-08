---
title: 'Topic 5. Resolution'
description: Summary of topic 5 of Logic for revision.
sidebar:
  label: '5. Resolution'
  order: 5
---

## Pieces

- [[clausula|Clause]]: a disjunction of literals. A CNF is a set of clauses.
- [[regla-de-resolucion|Resolution rule]]: `A ∨ B, ¬A ∨ C ⊢ B ∨ C`. It removes **one** pair of
  opposite literals at a time.
- [[clausula-vacia|Empty clause]] ■: comes from `P` and `¬P`. It is a contradiction.

## Method

- [[metodo-de-resolucion|Resolution method]]: reductio ad absurdum.
  `A₁, …, Aₙ ⊨ B` if and only if `A₁, …, Aₙ, ¬B` are inconsistent.

1. Premises and **negated conclusion**.
2. CNF of each one; split the clauses → set `S`.
3. Resolve; discard repeated clauses and tautologies.
4. ■ → valid. No ■ after trying everything → not valid.

## Linear resolution

- [[resolucion-lineal|Linear resolution]]: each resolvent is the next trunk clause; the side
  clause comes from `S` or is an earlier trunk clause; the rightmost literal of the trunk clause
  is removed.
- Revise the last decision if: the literal cannot be removed, the trunk clause is a tautology or
  it repeats an earlier one.
- [[conjunto-de-apoyo|Set of support]]: start with the clauses of the negated conclusion. If ■ is
  only reached from the premises, they are inconsistent.

## Simplification

- [[regla-del-literal-puro|Pure literal]]: if the opposite of a literal does not appear, discard
  the clauses containing it. Repeat.
- [[regla-de-subsuncion|Subsumption]]: if one clause contains another, discard the longer one.
