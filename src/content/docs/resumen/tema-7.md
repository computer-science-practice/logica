---
title: 'Tema 7. Interpretaciones y contraejemplos'
description: Resumen del tema 7 de Lógica para repasar.
sidebar:
  label: '7. Interpretaciones'
  order: 7
---

## Interpretación

- [[interpretacion-en-predicados|Interpretación]] `⟨D, Ip, Ic⟩`:
  1. un dominio `D` no vacío;
  2. un valor V o F para cada predicado con cada combinación de objetos (con 2 objetos y 2
     huecos, 4 valores);
  3. un objeto para cada constante.
- Una fórmula tiene **infinitas** interpretaciones.

## Valor de una fórmula

- [[cuantificadores-en-un-dominio-finito|Dominio finito]]: `∀` → conjunción; `∃` → disyunción.
  De fuera adentro; solo cambia la variable cuantificada.
- Con `D = {1, 2}`: `∀x ∃y P(x, y)` = `(P(1, 1) ∨ P(1, 2)) ∧ (P(2, 1) ∨ P(2, 2))`.

## Contraejemplos

- [[contraejemplo|Contraejemplo]]: premisas V y conclusión F. Uno basta para que no sea válido.
- Receta: dominio pequeño (1 objeto, luego 2), conclusión F primero, después premisas V.

| Para que sea… | `∀x A(x)` | `∃x A(x)` |
|---|---|---|
| V | todos V | alguno V |
| F | alguno F | todos F |

- Sin contraejemplo encontrado **no** se puede concluir que sea válido: hay infinitas
  interpretaciones. Para validar: deducción natural (tema 8) o resolución (tema 10).
