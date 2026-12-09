---
title: 'Tema 11. Programación lógica'
description: Resumen del tema 11 de Lógica para repasar.
sidebar:
  label: '11. Programación lógica'
  order: 11
---

## La idea

- [[programacion-logica|Programación lógica]]: el programa describe lo que es verdad; las
  respuestas las busca el ordenador por resolución.
- Prolog prueba las cláusulas **de arriba abajo**: el orden cambia el orden de las respuestas y
  puede hacer que una búsqueda no termine.

## Cómo se escribe

- Predicados y constantes en **minúscula** (`requiere`, `compiladores`); variables en
  **mayúscula** o con `_` (`X`, `Asignatura`). Cada cláusula acaba en **punto**.
- [[hecho|Hecho]]: `requiere(compiladores, algoritmos).` Se cumple sin condiciones.
- [[regla-prolog|Regla]]: `cabeza :- cuerpo.` `:-` es «si» (una implicación al revés) y la coma del
  cuerpo es «y».
- [[consulta|Consulta]]: `?- requiere(compiladores, X).` Sin variables, sí o no; con variables, los
  valores que la cumplen, en orden. «No» = no se puede demostrar con el programa.

## Como lógica

- Hecho → fórmula atómica: `R(c, a)`.
- Regla → `∀… (cuerpo → cabeza)`: `necesita(X, Y) :- requiere(X, Z), necesita(Z, Y).` es
  `∀x ∀y ∀z (R(x, z) ∧ N(z, y) → N(x, y))`. Una variable que solo está en el cuerpo se lee «alguna».
- Consulta → conclusión que se quiere demostrar; Prolog la niega y busca ■.
- [[clausula-de-horn|Cláusulas de Horn]]: como mucho un literal positivo. Hechos, reglas y consulta
  negada lo son; `T(x) ∨ P(x)` no se puede escribir en Prolog.

## Cómo responde

- [[resolucion-de-prolog|Resolución de Prolog]], siempre igual:
  1. Resolver el **primer** objetivo.
  2. Buscar cláusulas de **arriba abajo**.
  3. **Variables nuevas** cada vez que se usa una cláusula (`X₁`, `X₂`…).
  4. Unificar la cabeza con el objetivo y cambiar el objetivo por el cuerpo.
  5. Lista vacía (■) → una respuesta.
- [[vuelta-atras|Vuelta atrás]]: si ningún objetivo tiene cláusula que sirva, volver a la última
  elección con alternativas y deshacer lo de después. También se usa para buscar más respuestas.
- No termina si la recursión va primero: en las reglas recursivas, antes lo que avanza que la
  llamada recursiva, y los casos de salida arriba.
