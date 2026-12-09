---
title: 'Topic 11. Logic programming'
description: Summary of topic 11 of Logic for revision.
sidebar:
  label: '11. Logic programming'
  order: 11
---

## The idea

- [[programacion-logica|Logic programming]]: the program describes what is true; the computer
  looks for the answers by resolution.
- Prolog tries the clauses **from top to bottom**: the order changes the order of the answers and
  can make a search never end.

## How it is written

- Predicates and constants in **lowercase** (`requiere`, `compiladores`); variables in
  **uppercase** or starting with `_` (`X`, `Asignatura`). Every clause ends with a **full stop**.
- [[hecho|Fact]]: `requiere(compiladores, algoritmos).` It holds unconditionally.
- [[regla-prolog|Rule]]: `head :- body.` `:-` is «if» (an implication written backwards) and the
  comma in the body is «and».
- [[consulta|Query]]: `?- requiere(compiladores, X).` Without variables, yes or no; with variables,
  the values that satisfy it, in order. «No» = it cannot be proved from the program.

## As logic

- Fact → atomic formula: `R(c, a)`.
- Rule → `∀… (body → head)`: `necesita(X, Y) :- requiere(X, Z), necesita(Z, Y).` is
  `∀x ∀y ∀z (R(x, z) ∧ N(z, y) → N(x, y))`. A variable that is only in the body reads «some».
- Query → conclusion to be proved; Prolog negates it and looks for ■.
- [[clausula-de-horn|Horn clauses]]: at most one positive literal. Facts, rules and the negated
  query are Horn clauses; `T(x) ∨ P(x)` cannot be written in Prolog.

## How it answers

- [[resolucion-de-prolog|Prolog's resolution]], always the same:
  1. Resolve the **first** goal.
  2. Look for clauses from **top to bottom**.
  3. **Fresh variables** every time a clause is used (`X₁`, `X₂`…).
  4. Unify the head with the goal and replace the goal by the body.
  5. Empty list (■) → an answer.
- [[vuelta-atras|Backtracking]]: if a goal has no clause that works, go back to the last choice
  with alternatives and undo what came after. It is also used to look for more answers.
- It does not end if the recursion goes first: in recursive rules, put what makes progress before
  the recursive call, and the exit cases at the top.
