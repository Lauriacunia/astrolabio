# Astrolabio

A static web app that generates a printable planispheric astrolabe (PDF) for any municipality in Portugal. A later stage will teach people how to use it.

Read [docs/plan.md](docs/plan.md) before starting any task. It holds the scope, the geometry, the reference values and the acceptance criteria.

## Language

- Everything in this repo is in English: code, comments, docs, commit messages and PRs.
- The app and the PDF are in European Portuguese (`pt-PT`) only. There is no i18n: write visible text directly in Portuguese.
- The geometry code takes its visible text as input, so all Portuguese text stays out of the calculations.

## Architecture rules

- Angular 22, standalone, signals. No backend, no user accounts, no tracking.
- `src/app/astrolabe/` holds the geometry and astronomy as pure TypeScript. It must not import Angular, jsPDF or the DOM.
- That code produces neutral drawing primitives. The SVG preview and the PDF both render them, so the two can never disagree.
- Units: millimetres for lengths and radians for angles inside the geometry code. Convert degrees only at the edges.
- PDF output is vector only. Never rasterise the drawing.
- Don't add a dependency that is not listed in the plan without asking.

## Correctness rules

- A drawing that looks right is not evidence that it is right. Every geometry function needs a test against the reference values or an independent astronomy library.
- Never change an expected value or a tolerance just to make a test pass. Report the mismatch.
- Astronomical data (stars, coordinates) must record its source and epoch.
- Every text that involves the Sun must respect this rule: never look at the Sun through the sights. Use the shadow or the projected spot of light.

## Who does what

| Role | Responsibility |
| --- | --- |
| Main session | Coordinates, writes briefs, inspects the rendered PDF |
| `astrolabe-expert` | Formulas, expected values, astronomical data, content in European Portuguese |
| `ng-mates:developer` | All application code |
| `ng-mates:tester` | Geometry and PDF edge cases |
| `ng-mates:reviewer` | Read-only code review before a commit |

- Run agents one at a time. Give each one a narrow brief that points to the relevant plan section.
- Geometry, data or content change: expert, developer, tester, expert again, reviewer.
- Interface-only change: developer, then reviewer.

## Git

- Work on branches. Vercel publishes `main`, and gives other branches a preview URL.
- Commit or push only when the user asks.
