---
title: 'Topic 8. Natural deduction with quantifiers'
description: Summary of topic 8 of Logic for revision.
sidebar:
  label: '8. Deduction with quantifiers'
  order: 8
---

## Idea

- The nine rules of topic 3 still hold. Four are added: remove the quantifiers, work as usual and
  put them back.

## Rules

| Rule | Scheme | Condition |
|---|---|---|
| [[eliminacion-del-cuantificador-universal\|E∀]] | `∀x A(x) ⊢ A(t)` | `t` any term |
| [[introduccion-del-cuantificador-universal\|I∀]] | `A(u) ⊢ ∀x A(x)` | `u` arbitrary |
| [[eliminacion-del-cuantificador-existencial\|E∃]] | `∃x A(x) ⊢ A(a)` | `a` a **new** constant |
| [[introduccion-del-cuantificador-existencial\|I∃]] | `A(t) ⊢ ∃x A(x)` | `t` a constant or free variable |

- I∀: `u` does not appear in an open hypothesis; **all** its occurrences are replaced; the `x` is
  not captured.
- With `∀` and `∃` in the premises: first E∃ (new constant), then E∀ with that constant.

## Additional restrictions

- I∀ is not applied to `u` if the formula has an E∃ constant that depended on `u` (the `∃` was
  inside the scope of the `∀`). `∃y ∀x C(x, y)` does **not** follow from `∀x ∃y C(x, y)`.
- E∃ constants do not leave the subdeduction where they were created.

## Equivalences and derived rules

- [[de-morgan-cuantificadores|De Morgan]]: `¬∀x A(x) ⊣⊢ ∃x ¬A(x)` and `¬∃x A(x) ⊣⊢ ∀x ¬A(x)`.
- [[conmutatividad-de-los-cuantificadores|Commutativity]]: `∀x ∀y` = `∀y ∀x`; `∃x ∃y` =
  `∃y ∃x`. `∃y ∀x ⊢ ∀x ∃y`, but not the other way round.
- Renaming: `∀x A(x) ⊣⊢ ∀y A(y)`. `∀x A(x) ⊢ ∃x A(x)`.
- `∀` distributes over `∧`; `∃` distributes over `∨`.
- One direction only: `∃z (A(z) ∧ B(z)) ⊢ ∃x A(x) ∧ ∃y B(y)` and
  `∀x A(x) ∨ ∀y B(y) ⊢ ∀z (A(z) ∨ B(z))`.
