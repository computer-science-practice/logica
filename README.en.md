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
| Final exam | Ten random questions from the topics you choose. |
| Resources | Videos, open notes and external tools. |

Everything is available in Spanish and English. Spanish is the reference version.

## Structure

```
src/content/docs/        ← pages in Spanish
src/content/docs/en/     ← the same pages in English
astro.config.mjs         ← course configuration
```

The shared configuration, header, footer and deployment come from the shared
[toolkit](https://github.com/computer-science-practice/toolkit) repository.

## Working locally

Requires Node.js 22.23 or later.

```sh
npm install
npm run dev       # local server with live reload
npm run build     # builds the site into dist/
```

## Deployment

Changes go in through pull requests: `main` is protected and only what passes the tests, the build
and the site checks, which run automatically on every pull request, can be merged. Every merge into
`main` publishes the site to GitHub Pages automatically.

## Licence

- **Content** (everything in `src/content/`: lessons, concepts, summaries, exercises and
  exams): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en) ([legal code](LICENSE-CONTENT)). You may share and adapt it
  with credit to Computer Science Practice, for non-commercial purposes and under the same licence.
- **Code** (everything else): [MIT licence](LICENSE).
