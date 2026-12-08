---
title: 'Topic 3. Natural deduction'
description: Summary of topic 3 of Logic for revision.
sidebar:
  label: '3. Natural deduction'
  order: 3
---

## Notation

- [[demostracion|Proof]]: a numbered list; each line is a premise (**P**), a hypothesis (**H**)
  or follows from earlier ones by a rule (state the rule and the lines). `A₁, …, Aₙ ⊢ C`.
- [[subdeduccion|Subdeduction]]: an indented block that starts with a hypothesis. It only closes
  with I→, I¬ or E∨, and what is inside is not used outside. At the end, all closed.
- Rules act only on the **main connective**.
- `⊢` (there is a proof) and `⊨` (there is no counterexample) coincide in propositional logic. To
  show it is **not** valid you need a [[contraejemplo|counterexample]].

## Basic rules

| Rule | Scheme |
|---|---|
| [[introduccion-de-la-conjuncion\|I∧]] | `A, B ⊢ A ∧ B` |
| [[eliminacion-de-la-conjuncion\|E∧]] | `A ∧ B ⊢ A` (and `B`) |
| [[introduccion-de-la-disyuncion\|I∨]] | `A ⊢ A ∨ B`, with any `B` |
| [[eliminacion-de-la-disyuncion\|E∨]] | `A ∨ B`, `[A … C]`, `[B … C]` `⊢ C` |
| [[introduccion-de-la-implicacion\|I→]] | `[A … B] ⊢ A → B` |
| [[eliminacion-de-la-implicacion\|E→]] | `A → B, A ⊢ B` |
| [[introduccion-de-la-negacion\|I¬]] | `[A … B, ¬B] ⊢ ¬A` |
| [[eliminacion-de-la-negacion\|E¬]] | `¬¬A ⊢ A` |
| [[iteracion\|It]] | Repeat a line at the same level or further in, never outwards |

## Strategy

| Conclusion | Plan |
|---|---|
| `A → B` | Hypothesis `A`, reach `B`, I→ |
| `¬A` | Hypothesis `A`, contradiction, I¬ |
| `A ∧ B` | Each part separately, I∧ |
| `A ∨ B` | One part and I∨; otherwise, reductio |
| Atom `P` | Hypothesis `¬P`, contradiction, I¬ and E¬ |

- Premises: with `A → B`, look for `A`; with `∧`, split; with `∨`, proof by cases.

## Derived rules

| Rule | Scheme |
|---|---|
| [[silogismo-hipotetico\|SH]] | `A → B, B → C ⊢ A → C` |
| [[modus-tollens\|MT]] | `A → B, ¬B ⊢ ¬A` |
| [[silogismo-disyuntivo\|SD]] | `A ∨ B, ¬A ⊢ B` |
| [[quodlibet-sequitur\|QS]] | `A, ¬A ⊢ B` |

## Deductive equivalences

- [[equivalencia-deductiva|Deductive equivalence]] (`A ⊣⊢ B`): each one is proved from the
  other. It can be applied to a **part** of a statement.
- [[doble-negacion|Double negation]] (DN): `A ⊣⊢ ¬¬A`.
- [[contrarreciproco|Contrapositive]] (CR): `A → B ⊣⊢ ¬B → ¬A` (the converse `B → A` does not hold).
- Implication as disjunction (ID), `A → B ⊣⊢ ¬A ∨ B`, and negation of an implication (NI),
  `¬(A → B) ⊣⊢ A ∧ ¬B`.
- [[leyes-de-morgan|De Morgan]] (DM): `¬(A ∧ B) ⊣⊢ ¬A ∨ ¬B` and `¬(A ∨ B) ⊣⊢ ¬A ∧ ¬B`.
- Exportation (Exp): `(A ∧ B) → C ⊣⊢ A → (B → C)`.
- Commutativity (Conm): `A ∧ B ⊣⊢ B ∧ A` and `A ∨ B ⊣⊢ B ∨ A`.

## Theorems

- [[teorema|Theorem]] (`⊢ A`): proved without premises. In propositional logic, theorem =
  tautology.
- Identity `⊢ A → A`, [[principio-de-no-contradiccion|non-contradiction]] `⊢ ¬(A ∧ ¬A)` and
  [[principio-del-tercero-excluido|excluded middle]] `⊢ A ∨ ¬A`. In proofs, the last two are written
  directly with the abbreviations PNC and TE.
- A theorem can be written on any line. If `A ⊢ B`, then `⊢ A → B`.
