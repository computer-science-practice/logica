# Logic

The Logic course of **Computer Science Practice**, a project with study material for the
Computer Engineering degree. The content follows the curricula of Spanish universities.

Website: https://computer-science-practice.github.io/logica/en/

## Content

| Section | What it includes |
|---|---|
| Lessons | A full explanation of each topic. |
| Concepts | One card per concept: definitions, laws, theorems… |
| Summary | A condensed version of each topic, for review. |
| Exercises | Interactive exercises linked to the concepts they practise. |
| Quick practice | Random exercises one at a time, from the topics and levels you choose. |
| Final exam | Ten random questions from the topics you choose. |
| Resources | Videos, open notes and external tools. |
| References | Where the material comes from, with the subject's bibliography. |

Everything is available in Spanish and English. Spanish is the reference version.

## Syllabus

Twelve topics in four blocks:

**Propositional logic**

1. [Language and formalisation](https://computer-science-practice.github.io/logica/en/temario/tema-1/)
2. [Truth tables](https://computer-science-practice.github.io/logica/en/temario/tema-2/)
3. [Natural deduction](https://computer-science-practice.github.io/logica/en/temario/tema-3/)
4. [Normal forms](https://computer-science-practice.github.io/logica/en/temario/tema-4/)
5. [Resolution](https://computer-science-practice.github.io/logica/en/temario/tema-5/)

**Predicate logic**

6. [Predicate language and formalisation](https://computer-science-practice.github.io/logica/en/temario/tema-6/)
7. [Interpretations and counterexamples](https://computer-science-practice.github.io/logica/en/temario/tema-7/)
8. [Natural deduction with quantifiers](https://computer-science-practice.github.io/logica/en/temario/tema-8/)
9. [Skolem normal form](https://computer-science-practice.github.io/logica/en/temario/tema-9/)
10. [Resolution and unification](https://computer-science-practice.github.io/logica/en/temario/tema-10/)

**Logic programming**

11. [Logic programming](https://computer-science-practice.github.io/logica/en/temario/tema-11/)

**Further topics**

12. [Semantic tableaux](https://computer-science-practice.github.io/logica/en/temario/tema-12/)

## Structure

```
src/content/docs/        ← pages in Spanish
src/content/docs/en/     ← the same pages in English
astro.config.mjs         ← course configuration
```

The shared configuration, header, footer and deployment come from the shared
[toolkit](https://github.com/computer-science-practice/toolkit) repository.

## Deployment

Changes go in through pull requests: `main` is protected and only what passes the tests, the build
and the site checks, which run automatically on every pull request, can be merged. Every merge into
`main` publishes the site to GitHub Pages automatically.

## Licence

- **Content** (everything in `src/content/`: lessons, concepts, summaries, exercises and
  exams): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en) ([legal code](LICENSE-CONTENT)). You may share and adapt it
  with credit to Computer Science Practice, for non-commercial purposes and under the same licence.
- **Code** (everything else): [MIT licence](LICENSE).
