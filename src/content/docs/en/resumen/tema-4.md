---
title: 'Topic 4. Normal forms'
description: Summary of topic 4 of Logic for revision.
sidebar:
  label: '4. Normal forms'
  order: 4
---

## Boolean algebra

- [[algebra-de-boole|Boolean algebra]]: `∧`, `∨`, `¬`, `⊤` (always T) and `⊥` (always F). Each
  law has two versions: swap `∧` ↔ `∨` and `⊤` ↔ `⊥`.

| Law | With `∧` | With `∨` |
|---|---|---|
| [[idempotencia\|Idempotence]] | `A ∧ A ≡ A` | `A ∨ A ≡ A` |
| Commutativity | `A ∧ B ≡ B ∧ A` | `A ∨ B ≡ B ∨ A` |
| Associativity | `A ∧ (B ∧ C) ≡ (A ∧ B) ∧ C` | `A ∨ (B ∨ C) ≡ (A ∨ B) ∨ C` |
| [[absorcion\|Absorption]] | `A ∧ (A ∨ B) ≡ A` | `A ∨ (A ∧ B) ≡ A` |
| Bottom | `A ∧ ⊥ ≡ ⊥` | `A ∨ ⊥ ≡ A` |
| Top | `A ∧ ⊤ ≡ A` | `A ∨ ⊤ ≡ ⊤` |
| [[complementariedad\|Complementation]] | `A ∧ ¬A ≡ ⊥` | `A ∨ ¬A ≡ ⊤` |

- [[distributividad|Distributivity]]: `A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C)` and
  `A ∨ (B ∧ C) ≡ (A ∨ B) ∧ (A ∨ C)`.
- Also: [[leyes-de-morgan|De Morgan]] and [[doble-negacion|double negation]].
- `A → B ≡ ¬A ∨ B` and `A ↔ B ≡ (¬A ∨ B) ∧ (¬B ∨ A)`.

## Normal forms

- [[literal|Literal]]: an atom or a negated atom.
- [[forma-normal-conjuntiva|CNF]]: a conjunction of disjunctions of literals ("and" outside,
  "or" inside).
- [[forma-normal-disyuntiva|DNF]]: a disjunction of conjunctions of literals ("or" outside,
  "and" inside).

Steps for the CNF:

1. Remove `→` and `↔`.
2. Negations down to the atoms (De Morgan).
3. Remove double negations.
4. Distribute `∨` over `∧` (for the DNF, `∧` over `∨`).
5. Simplify.

- DNF from the table: one conjunction per row with T, joined with `∨`.

## Uses

- Same CNF (or DNF) → equivalent. Different CNFs do **not** prove they are not.
- Tautological CNF: each disjunction has a literal and its negation.
- The CNF prepares for resolution (topic 5).
