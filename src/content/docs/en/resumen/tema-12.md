---
title: 'Topic 12. Semantic tableaux'
description: Summary of topic 12 of Logic for revision.
sidebar:
  label: '12. Semantic tableaux'
  order: 12
---

## The idea

- [[arbol-semantico|Semantic tableau]]: it looks for a counterexample. It starts with the **premises** and
  the **negated conclusion**, all true at the same time, and breaks them down.
- Every branch closed → **valid**. An open and complete branch → **not valid**, and the counterexample is on
  it.

## The rules

[[reglas-del-arbol|Rules for the connectives]]:

| On the same branch | Splits the branch in two |
|---|---|
| `A ∧ B`: `A` and `B` | `A ∨ B`: `A` / `B` |
| `¬(A ∨ B)`: `¬A` and `¬B` | `¬(A ∧ B)`: `¬A` / `¬B` |
| `¬(A → B)`: `A` and `¬B` | `A → B`: `¬A` / `B` |
| | `A ↔ B`: `A` and `B` / `¬A` and `¬B` |
| | `¬(A ↔ B)`: `A` and `¬B` / `¬A` and `B` |

- `¬¬A` is `A`. Nothing is applied to literals.
- The result goes on **every open branch** that passes through the formula. Each formula is used once.
- Order: first what continues on the same branch, then what closes one of the two at once.

## The branches

- [[rama-cerrada|Closed]] (✗): it contains a formula and its negation, on the same path.
- [[rama-completa|Open and complete]] (○): no contradictions and every rule applied. One is enough.
- Reading the counterexample: `P` on the branch → T; `¬P` → F; if it does not appear, either.

## What the tableau starts with

What you want to know is true if **every** branch closes:

- Valid argument: premises and `¬` conclusion.
- Tautology: `¬A`. Contradiction: `A`.
- `A` and `B` equivalent: `¬(A ↔ B)`.
- Inconsistent premises: the premises alone.

Some formulas are [[conjunto-satisfacible|satisfiable]] if an open and complete branch is left. The tableau
of `A` not closing does **not** prove that `A` is a tautology.

## The quantifiers

- `∃x A(x)` and `¬∀x A(x)`: a constant **new** to the branch, **once**.
- `∀x A(x)` and `¬∃x A(x)`: **any** constant on the branch, as many times as needed. If another constant
  appears, apply it to that one too.
- Existentials first, universals afterwards.
- Complete branch: every universal applied to every constant. Counterexample: the domain is the constants on
  the branch.
- It may **never finish**, as with `∀x ∃y S(x, y)`. With predicates no method always decides.
