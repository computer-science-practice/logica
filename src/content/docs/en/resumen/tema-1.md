---
title: 'Topic 1. Language and formalisation'
description: Summary of Logic topic 1 for review.
sidebar:
  label: '1. Language and formalisation'
  order: 1
---

## Arguments

- An [[razonamiento|argument]] starts from some [[premisa|premises]] and reaches a
  [[conclusion|conclusion]].
- Logic cares whether the step is legitimate, not whether the sentences are true in the world.
- Form: `A₁, …, Aₙ ∴ B`. «Therefore», «so»… only mark the conclusion.

## Propositional language

- It is a [[lenguaje-formal|formal language]]: every expression has only one reading.
- Only [[frase-declarativa|declarative sentences]] (true or false) are formalised.
- [[atomo|Atom]]: a simple sentence, with a capital letter. No connectives inside, and
  positive; same meaning, same atom.

| Connective | Formula | In English |
|---|:-:|---|
| [[negacion\|Negation]] | `¬A` | not, never, nor |
| [[conjuncion\|Conjunction]] | `A ∧ B` | and, but, although, comma |
| [[disyuncion\|Disjunction]] | `A ∨ B` | or (possibly both) |
| [[implicacion\|Implication]] | `A → B` | if A, B · B if A · when A, B |
| [[bicondicional\|Biconditional]] | `A ↔ B` | A if and only if B |
| [[disyuncion-exclusiva\|Exclusive disjunction]] | `(A ∨ B) ∧ ¬(A ∧ B)` | either A or B, but not both |

- [[enunciado|Statements]]: atoms, `¬A` and `(A ∘ B)` with `∘` a binary connective. Nothing
  else.

## Precedence

- Every convention: `¬` > `∧`, `∨` > `→` > `↔`.
- They differ on `∧` versus `∨` and on chains of `→`: use parentheses there
  ([[prioridad-de-las-conectivas|connective precedence]]).

## Formalising

1. Atoms. 2. Connectives, including implicit ones. 3. Formula with its parentheses.

- Punctuation decides the parentheses.
- Formalise what the text says, not what you know.
- Long sentences: main connective first, each piece separately.

## Conditions

| Kind | Signals | Formula |
|---|---|---|
| [[condicion-suficiente\|Sufficient]]: A is enough for B | if A, B · B if A · when A · whenever A | `A → B` |
| [[condicion-necesaria\|Necessary]]: no B without A | B only if A · only when A · B requires A | `B → A` or `¬A → ¬B` |
| Necessary and sufficient | A if and only if B | `A ↔ B` |

- «Only if» turns the arrow around.
- `→` says nothing about causes or time.
