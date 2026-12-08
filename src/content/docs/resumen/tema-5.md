---
title: 'Tema 5. Resolución'
description: Resumen del tema 5 de Lógica para repasar.
sidebar:
  label: '5. Resolución'
  order: 5
---

## Piezas

- [[clausula|Cláusula]]: disyunción de literales. Una FNC es un conjunto de cláusulas.
- [[regla-de-resolucion|Regla de resolución]]: `A ∨ B, ¬A ∨ C ⊢ B ∨ C`. Elimina **una** pareja
  de literales contrarios cada vez.
- [[clausula-vacia|Cláusula vacía]] ■: sale de `P` y `¬P`. Es una contradicción.

## Método

- [[metodo-de-resolucion|Método de resolución]]: reducción al absurdo.
  `A₁, …, Aₙ ⊨ B` si y solo si `A₁, …, Aₙ, ¬B` son inconsistentes.

1. Premisas y **negación de la conclusión**.
2. FNC de cada una; separar las cláusulas → conjunto `S`.
3. Resolver; descartar repetidas y tautologías.
4. ■ → válido. Sin ■ tras probarlo todo → no válido.

## Resolución lineal

- [[resolucion-lineal|Resolución lineal]]: cada resolvente es la troncal siguiente; la lateral
  es de `S` o una troncal anterior; se elimina el literal de más a la derecha de la troncal.
- Replantear la última decisión si: no se puede eliminar el literal, la troncal es una
  tautología o repite una anterior.
- [[conjunto-de-apoyo|Conjunto de apoyo]]: empezar por las cláusulas de la negación de la
  conclusión. Si solo se llega a ■ desde las premisas, son inconsistentes.

## Simplificación

- [[regla-del-literal-puro|Literal puro]]: si el contrario de un literal no aparece, se
  descartan las cláusulas que lo contienen. Repetir.
- [[regla-de-subsuncion|Subsunción]]: si una cláusula contiene a otra, se descarta la larga.
