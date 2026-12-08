---
title: 'Tema 6. Lenguaje y formalización de predicados'
description: Resumen del tema 6 de Lógica para repasar.
sidebar:
  label: '6. Lenguaje de predicados'
  order: 6
---

## Por qué hace falta

- Los átomos son cajas cerradas: «Todos los informáticos programan. Laura es informática. Laura
  programa» no se puede validar con enunciados. Los predicados miran dentro de las frases.

## Piezas

- [[predicado|Predicado]]: enunciado con huecos. `I(x)` (propiedad), `A(x, y)` (relación). El
  orden de las variables importa.
- [[dominio|Dominio]]: objetos de los que se habla. Nunca vacío.
- [[constante|Constante]] (`a`, `b`…): un objeto concreto. [[variable|Variable]] (`x`, `y`…):
  uno cualquiera. Las dos son [[termino|términos]].
- [[cuantificador-universal|∀]]: para todos. [[cuantificador-existencial|∃]]: para al menos uno.
- En un dominio finito \{a, b\}: `∀x P(x)` = `P(a) ∧ P(b)`; `∃x P(x)` = `P(a) ∨ P(b)`.

## Fórmulas

- [[formula|Fórmula]]: predicados con términos, conectivas y cuantificadores.
- El cuantificador afecta solo a lo que va justo detrás: `∀x P(x) ∧ Q(x)` es
  `(∀x P(x)) ∧ Q(x)`.
- [[ambito|Ámbito]]: lo que afecta un cuantificador. [[variable-ligada|Ligada]]: dentro del
  ámbito de su cuantificador. [[variable-libre|Libre]]: fuera. Se mira cada aparición.
- [[formula-cerrada|Cerrada]]: sin variables libres. Solo las cerradas son V o F; una
  formalización siempre es cerrada.

## Formalizar

- Pasos: dominio, predicados atómicos, constantes, una fórmula cerrada por frase.
- [[formalizacion-con-cuantificadores|Selección y propiedades]]:

| Frase | Patrón |
|---|---|
| Todos los S son P | `∀x (S(x) → P(x))` |
| Algunos S son P | `∃x (S(x) ∧ P(x))` |
| Ningún S es P | `∀x (S(x) → ¬P(x))` o `¬∃x (S(x) ∧ P(x))` |
| No todos los S son P | `¬∀x (S(x) → P(x))` o `∃x (S(x) ∧ ¬P(x))` |
| Solo los S son P | `∀x (P(x) → S(x))` |

- `∀` va con `→`; `∃` va con `∧`.
- El orden de los cuantificadores importa: `∀x ∃y A(x, y)` (cada uno admira a alguien) no es
  `∃y ∀x A(x, y)` (hay alguien admirado por todos).
