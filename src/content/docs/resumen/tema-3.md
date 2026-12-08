---
title: 'Tema 3. Deducción natural'
description: Resumen del tema 3 de Lógica para repasar.
sidebar:
  label: '3. Deducción natural'
  order: 3
---

## Notación

- [[demostracion|Demostración]]: lista numerada; cada línea es premisa (**P**), hipótesis (**H**)
  o sale de las anteriores por una regla (se indican la regla y las líneas). `A₁, …, Aₙ ⊢ C`.
- [[subdeduccion|Subdeducción]]: bloque sangrado que empieza con una hipótesis. Se cierra solo con
  I→, I¬ o E∨, y lo de dentro no se usa fuera. Al final, todas cerradas.
- Las reglas actúan solo sobre la **conectiva principal**.
- `⊢` (hay demostración) y `⊨` (no hay contraejemplo) coinciden en enunciados. Para probar que
  **no** es válido hace falta un [[contraejemplo|contraejemplo]].

## Reglas básicas

| Regla | Esquema |
|---|---|
| [[introduccion-de-la-conjuncion\|I∧]] | `A, B ⊢ A ∧ B` |
| [[eliminacion-de-la-conjuncion\|E∧]] | `A ∧ B ⊢ A` (y `B`) |
| [[introduccion-de-la-disyuncion\|I∨]] | `A ⊢ A ∨ B`, con cualquier `B` |
| [[eliminacion-de-la-disyuncion\|E∨]] | `A ∨ B`, `[A … C]`, `[B … C]` `⊢ C` |
| [[introduccion-de-la-implicacion\|I→]] | `[A … B] ⊢ A → B` |
| [[eliminacion-de-la-implicacion\|E→]] | `A → B, A ⊢ B` |
| [[introduccion-de-la-negacion\|I¬]] | `[A … B, ¬B] ⊢ ¬A` |
| [[eliminacion-de-la-negacion\|E¬]] | `¬¬A ⊢ A` |
| [[iteracion\|It]] | Repetir una línea en el mismo nivel o más adentro, nunca hacia fuera |

## Estrategia

| Conclusión | Plan |
|---|---|
| `A → B` | Hipótesis `A`, llegar a `B`, I→ |
| `¬A` | Hipótesis `A`, contradicción, I¬ |
| `A ∧ B` | Cada parte por separado, I∧ |
| `A ∨ B` | Una parte e I∨; si no, reducción al absurdo |
| Átomo `P` | Hipótesis `¬P`, contradicción, I¬ y E¬ |

- Premisas: con `A → B`, buscar `A`; con `∧`, separar; con `∨`, prueba por casos.

## Reglas derivadas

| Regla | Esquema |
|---|---|
| [[silogismo-hipotetico\|SH]] | `A → B, B → C ⊢ A → C` |
| [[modus-tollens\|MT]] | `A → B, ¬B ⊢ ¬A` |
| [[silogismo-disyuntivo\|SD]] | `A ∨ B, ¬A ⊢ B` |
| [[quodlibet-sequitur\|QS]] | `A, ¬A ⊢ B` |

## Equivalencias deductivas

- [[equivalencia-deductiva|Equivalencia deductiva]] (`A ⊣⊢ B`): cada uno se demuestra a partir
  del otro. Se puede aplicar a una **parte** de un enunciado.
- [[doble-negacion|Doble negación]] (DN): `A ⊣⊢ ¬¬A`.
- [[contrarreciproco|Contrarrecíproco]] (CR): `A → B ⊣⊢ ¬B → ¬A` (la recíproca `B → A` no vale).
- Implicación como disyunción (ID), `A → B ⊣⊢ ¬A ∨ B`, y negación de la implicación (NI),
  `¬(A → B) ⊣⊢ A ∧ ¬B`.
- [[leyes-de-morgan|De Morgan]] (DM): `¬(A ∧ B) ⊣⊢ ¬A ∨ ¬B` y `¬(A ∨ B) ⊣⊢ ¬A ∧ ¬B`.
- Exportación (Exp): `(A ∧ B) → C ⊣⊢ A → (B → C)`.
- Conmutatividad (Conm): `A ∧ B ⊣⊢ B ∧ A` y `A ∨ B ⊣⊢ B ∨ A`.

## Teoremas

- [[teorema|Teorema]] (`⊢ A`): se demuestra sin premisas. En enunciados, teorema = tautología.
- Identidad `⊢ A → A`, [[principio-de-no-contradiccion|no contradicción]] `⊢ ¬(A ∧ ¬A)` y
  [[principio-del-tercero-excluido|tercero excluido]] `⊢ A ∨ ¬A`. En las demostraciones, los dos
  últimos se escriben directamente con las abreviaturas PNC y TE.
- Un teorema se puede escribir en cualquier línea. Si `A ⊢ B`, entonces `⊢ A → B`.
