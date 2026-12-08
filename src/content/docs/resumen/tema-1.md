---
title: 'Tema 1. Lenguaje y formalización'
description: Resumen del tema 1 de Lógica para repasar.
sidebar:
  label: '1. Lenguaje y formalización'
  order: 1
---

## Razonamientos

- Un [[razonamiento]] parte de unas [[premisa|premisas]] y llega a una [[conclusion|conclusión]].
- A la lógica le importa si el paso es legítimo, no si las frases son ciertas en el mundo.
- Forma: `A₁, …, Aₙ ∴ B`. «Por tanto», «así que»… solo marcan la conclusión.

## Lenguaje de enunciados

- Es un [[lenguaje-formal|lenguaje formal]]: cada expresión tiene una sola lectura.
- Solo se formalizan [[frase-declarativa|frases declarativas]] (verdaderas o falsas).
- [[atomo|Átomo]]: frase simple, con una letra mayúscula. Sin conectivas dentro y en positivo;
  mismo significado, mismo átomo.

| Conectiva | Fórmula | En castellano |
|---|:-:|---|
| [[negacion\|Negación]] | `¬A` | no, nunca, ni |
| [[conjuncion\|Conjunción]] | `A ∧ B` | y, pero, aunque, coma |
| [[disyuncion\|Disyunción]] | `A ∨ B` | o (pueden ser las dos) |
| [[implicacion\|Implicación]] | `A → B` | si A, B · B si A · cuando A, B |
| [[bicondicional\|Bicondicional]] | `A ↔ B` | A si y solo si B |
| [[disyuncion-exclusiva\|Disyunción exclusiva]] | `(A ∨ B) ∧ ¬(A ∧ B)` | o A o B, pero no las dos |

- [[enunciado|Enunciados]]: átomos, `¬A` y `(A ∘ B)` con `∘` una conectiva binaria. Nada más.

## Prioridad

- Todos los convenios: `¬` > `∧`, `∨` > `→` > `↔`.
- Difieren en `∧` frente a `∨` y en cadenas de `→`: ahí, paréntesis
  ([[prioridad-de-las-conectivas|prioridad de las conectivas]]).

## Formalizar

1. Átomos. 2. Conectivas, también las implícitas. 3. Fórmula con sus paréntesis.

- La puntuación decide los paréntesis.
- Formaliza lo que dice el texto, no lo que sabes.
- Frases largas: conectiva principal primero, cada trozo por separado.

## Condiciones

| Tipo | Señales | Fórmula |
|---|---|---|
| [[condicion-suficiente\|Suficiente]]: A basta para B | si A, B · B si A · cuando A · siempre que A | `A → B` |
| [[condicion-necesaria\|Necesaria]]: sin A no hay B | B solo si A · solo cuando A · para B hace falta A | `B → A` o `¬A → ¬B` |
| Necesaria y suficiente | A si y solo si B | `A ↔ B` |

- «Solo si» da la vuelta a la flecha.
- `→` no habla de causas ni de tiempo.
