# Agent Guide - Token Cost Calculator

## Project Purpose
A vanilla HTML/CSS/JS web app to calculate Cursor model costs based on token usage. It scrapes the official docs and displays results in a sortable, filterable table.

## Key Files for Agents
- `lib/core.js`: **Logic Hub**. Contains `parseMarkdown` (scrapes docs), `sortModels`, `computeCosts`, and `toggleModel`. This is where all data transformation lives.
- `app.js`: **State Hub**. Manages `localStorage`, DOM updates, and the secure bridge (proxy) for fetching data.
- `index.html` / `style.css`: **UI Hub**. Zen-like design with a focus on simplicity.
- `data/models.json`: **Seed Data**. Initial models loaded if no cache exists.
- `tests/e2e.spec.js`: **Playwright Tests**. E2E suite to verify the whole flow.

## Critical Patterns
- **Pure Functions**: Keep `lib/core.js` pure for easy unit testing.
- **State Persistence**: All user inputs (tokens, disabled models, sort) must persist in `localStorage` via the `saveState()` function in `app.js`.
- **Parsing Logic**: The parser specifically targets the `### Model pricing` section in the markdown. It must handle Markdown links (`[Model](url)`) and `$` price prefixes.
- **CORS Mitigation**: Direct fetch to `cursor.com` is blocked on localhost. Use the `allorigins.win` proxy bridge as implemented in `app.js`.

## Tech Stack
- Vanilla JavaScript (ESM)
- Vanilla CSS (Custom properties)
- HTML5
- Mocha/Chai (Unit tests)
- Playwright (E2E tests)

## Maintenance
When adding new models or changing pricing logic, always update `tests.js` first to ensure the core transformation logic remains stable.
