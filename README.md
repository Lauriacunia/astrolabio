<div align="center">

<img src="docs/images/cover.png" alt="Astrolab: a violet line drawing of a paper astrolabe set for Porto, latitude 41.15° N, with the words «Print, build, read the sky»" width="100%">

# Astrolab

**Pick your town in Portugal, print a PDF, and build an astrolabe that works under your own sky.**

[![Angular 22](https://img.shields.io/badge/Angular-22-dd0031?logo=angular&logoColor=white)](https://angular.dev) [![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white)](https://threejs.org) [![308 municipalities](https://img.shields.io/badge/municipalities-308-3d2be0)](docs/data/README.md) [![MIT licence](https://img.shields.io/badge/licence-MIT-3d2be0)](LICENSE)

### [🔭 Make yours](https://astrolabio-mocha.vercel.app)

</div>

For centuries, people found the time by turning a disc of brass against the stars. It is a map of the sky that you hold in your hand, and it is still one of the best ways to see why the sky moves the way it does. There is a catch: an astrolabe is drawn for one latitude, so the one in the museum shop was probably made for somebody else's sky.

Astrolab draws yours. Choose any of Portugal's 308 municipalities, from Melgaço to Corvo, and your browser makes a ten-sheet PDF at real size, with the parts to cut out and the steps to put them together. The site and the PDF are in European Portuguese, because that is where the instrument works.

<div align="center">

<img src="docs/images/astrolabe.gif" alt="Animation: the astrolabe turns, opens into its split pin, rule, rete, body and alidade, and closes again" width="800">

*The five parts, drawn from the same geometry as the PDF. This one is set for Porto.*

</div>

## What you get

- **An astrolabe for your latitude.** The plate, with its horizon and altitude curves, is calculated for your municipality, not for the nearest big city.
- **Two star maps to choose from.** Print the *rete*, the part that turns, on clear film with 330 stars and constellation lines, or cut it out of card with 25 bright stars.
- **Instructions for people who have never done this.** Nine illustrated steps, a list of materials, and five checks to know that it came out right.
- **Your clock time, too.** An astrolabe gives solar time, so the PDF includes a table to turn it into the time on your watch, with summer time already counted.
- **A look inside before you print.** A 3D model comes apart into its pieces, and you can turn it round to see the back.
- **Nothing to sign up for.** It is free, there are no accounts and no tracking, and the PDF is made on your own device.

<div align="center">

<img src="docs/images/pdf-index.png" alt="Page 1 of the PDF: print settings, index, the two star maps and the materials" width="24%">
<img src="docs/images/pdf-front.png" alt="Page 2: the front of the astrolabe, with the hour ring and the altitude curves for Porto" width="24%">
<img src="docs/images/pdf-star-map.png" alt="Page 4: the star map to print on clear film" width="24%">
<img src="docs/images/pdf-assembly.png" alt="Page 7: the first six assembly steps along a dashed path" width="24%">

*Four of the ten sheets, made for Porto.*

</div>

## Build one

1. Open [the site](https://astrolabio-mocha.vercel.app), choose your municipality and download the PDF.
2. Print it on **A4, at 100 %, with no margins**. Never use "fit to page".
3. Measure the ruler printed on each page of parts. It must be exactly **100 mm**, or the pieces will not match.
4. Follow pages 7 and 8. You need paper, card, stiff board, a split pin, glue and some patience. Cutting the board is a job for an adult.

> [!WARNING]
> Never look at the Sun, and never through the sights of the astrolabe. Use only the shadow or the spot of light they cast.

## How it works

Everything starts from one set of drawings. Follow the arrows from your municipality: the preview, the PDF and the 3D model all come out of the same geometry, so they cannot disagree.

```mermaid
flowchart LR
  T["Your municipality<br/>latitude, longitude, time zone"] --> G["Geometry<br/>stereographic projection"]
  S["Star catalogue<br/>330 stars, epoch 2030"] -->|"calculated beforehand"| R["Two retes"]
  G --> P["Drawing primitives<br/>lines, arcs, text in mm"]
  R --> P
  P --> V["SVG preview"]
  P --> F["PDF at real size"]
  P --> M["3D model"]
```

The trick is an old one. Seen from the south celestial pole, every circle in the sky lands on flat paper as another circle or a straight line. That is why a map of the sky fits on a disc, and why it can be drawn with a compass.

## How accurate is it?

A drawing that looks right is not evidence that it is right. So the tests compare it with [astronomy-engine](https://github.com/cosinekitty/astronomy), a library that the app itself never uses.

| What is compared | Result |
| --- | --- |
| Sunrise and sunset read from the drawing, for all 308 municipalities, at the solstices and equinoxes | Within 28 seconds |
| Altitudes of bright stars over Porto, on a winter evening | Within 0.1° |
| Positions of 37 stars, against the US Naval Observatory | Within 0.011° |
| Municipal seats, inside their official boundary | 308 of 308 |

Paper, scissors and hands add their own error. Expect to be 15 to 30 minutes off the first few times you read the hour. That is an estimate, to be replaced with real measurements.

## Run it locally

You need [Node.js](https://nodejs.org) 24.15 or a later 24 release.

```bash
git clone https://github.com/Lauriacunia/astrolabio.git
cd astrolabio
npm ci
npm start
```

Then open <http://localhost:4200>. A link can carry a municipality, as in <http://localhost:4200/?place=porto>.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests with Vitest |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` | Builds the static site into `dist/astrolabio/browser` |
| `npm run generate:pdf -- faro tmp/pdf` | Writes the PDF of a municipality without opening a browser |
| `npm run generate:retes` | Calculates the two star maps again after a change to the stars or the geometry |

## Under the hood

| Choice | Why |
| --- | --- |
| **Geometry in plain TypeScript** | It knows nothing about Angular, the PDF library or the browser, so it can be tested on its own |
| **Vector PDF with jsPDF** | Lines stay sharp at any resolution, and 100 mm is 100 mm |
| **No server** | The site is a static Angular build, and the browser does all the work |
| **Star maps calculated beforehand** | They are the same for the whole country and slow to compute, so a phone does not have to |
| **Three.js loaded later** | The page works without it. If 3D is not available, you see the flat drawings |

<details>
<summary><strong>Where things live</strong></summary>

```text
src/app/astrolabe/   geometry, astronomy, page layout and Portuguese texts
src/app/pdf/         turns the drawings into a PDF
src/app/scene3d/     turns the drawings into a 3D model
src/app/             the page
scripts/             PDF and star maps from the command line
docs/                plan, specifications, validation and sources
```

Start with the [project plan](docs/plan.md). It holds the formulas, the reference values and the reasons behind each decision. The two validation reports cover the [front plate and film rete](docs/validation-front.md) and the [other parts](docs/validation-parts.md).

</details>

## What comes next

Stage 1, the printable astrolabe, is online. Stage 2 will teach how to use it, starting with telling the time by the Sun. It comes after the first paper astrolabe has been built and tried out.

## Credits and licences

The code is under the [MIT licence](LICENSE). Data and fonts keep their own:

- **Municipalities:** Direção-Geral do Território (DGT), CAOP, CC BY 4.0, adapted.
- **Coordinates of the municipal seats:** GeoNames, CC BY 4.0, adapted, and Wikidata, CC0.
- **Star names:** IAU Working Group on Star Names, CC BY.
- **Star data:** Hipparcos (ESA 1997; van Leeuwen 2007) and Bright Star Catalogue, via VizieR, CDS, Strasbourg.
- **Fonts:** Archivo and IBM Plex Mono, SIL Open Font License 1.1.

Links, methods and checks are in [docs/data/README.md](docs/data/README.md).

This is an educational, non-profit project. It was built with the help of artificial intelligence, so it may contain mistakes. The calculations were checked, but the accuracy depends on how it is printed and put together. Do not use it for navigation or for safety decisions.

---

<div align="center">

**Made one paper star at a time by [Laura Acuña](https://www.linkedin.com/in/lauriacunia)**

Built one, or found a star out of place? [Say hello on LinkedIn](https://www.linkedin.com/in/lauriacunia) or see more on [GitHub](https://github.com/Lauriacunia) 👋

</div>
