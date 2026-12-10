---
title: 'Topic 6. Predicate language and formalisation'
description: Summary of topic 6 of Logic for revision.
sidebar:
  label: '6. Predicate language'
  order: 6
---

## Why it is needed

- Atoms are closed boxes: "All computer scientists program. Laura is a computer scientist. Laura
  programs" cannot be validated with statements. Predicates look inside the sentences.

## Pieces

- [[predicado|Predicate]]: a statement with gaps. `I(x)` (property), `A(x, y)` (relation). The
  order of the variables matters.
- [[dominio|Domain]]: the objects being talked about. Never empty.
- [[constante|Constant]] (`a`, `b`…): a specific object. [[variable|Variable]] (`x`, `y`…): any
  object. Both are [[termino|terms]].
- [[cuantificador-universal|∀]]: for all. [[cuantificador-existencial|∃]]: for at least one.
- In a finite domain \{a, b\}: `∀x P(x)` = `P(a) ∧ P(b)`; `∃x P(x)` = `P(a) ∨ P(b)`.

## Formulas

- [[formula|Formula]]: predicates with terms, connectives and quantifiers.
- A quantifier only affects what comes right after it: `∀x P(x) ∧ Q(x)` is
  `(∀x P(x)) ∧ Q(x)`.
- [[ambito|Scope]]: what a quantifier affects. [[variable-ligada|Bound]]: inside the scope of its
  quantifier. [[variable-libre|Free]]: outside it. Look at each occurrence.
- [[formula-cerrada|Closed]]: no free variables. Only closed formulas are T or F; a formalisation
  is always closed.

## Formalising

- Steps: domain, atomic predicates, constants, one closed formula per sentence.
- [[formalizacion-con-cuantificadores|Selection and properties]]:

| Sentence | Pattern |
|---|---|
| All S are P | `∀x (S(x) → P(x))` |
| Some S are P | `∃x (S(x) ∧ P(x))` |
| No S is P | `∀x (S(x) → ¬P(x))` or `¬∃x (S(x) ∧ P(x))` |
| Not all S are P | `¬∀x (S(x) → P(x))` or `∃x (S(x) ∧ ¬P(x))` |
| Only S are P | `∀x (P(x) → S(x))` |

- `∀` goes with `→`; `∃` goes with `∧`.
- The order of quantifiers matters: `∀x ∃y A(x, y)` (each one admires someone) is not
  `∃y ∀x A(x, y)` (someone is admired by all).
