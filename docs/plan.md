# Project plan

Status: approved by the owner. Steps 1 and 2 are done, except for checking the first Vercel deploy.

The project is called **Astrolab**. The instrument is «astrolábio», in lower case. The repository, package name, addresses and downloaded file names keep `astrolabio`.

## Goal

Choose your municipality in Portugal, download a PDF, and build an astrolabe that works there. Then learn how to use it.

- **Stage 1:** generate the PDF, including assembly instructions.
- **Stage 2:** teach how to use it. Planned after someone has built and tried the stage 1 astrolabe.

Out of scope for now: 3D models, the mariner's astrolabe, locations outside Portugal, device geolocation, user accounts and any backend.

## Stage 1 scope

### Web app

- Municipality selector (the browser's own, with no search box, by the owner's decision on 2026-12-27), live preview and download button, on a single page.
- The web page and the PDF speak to the reader as «tu» ([web-copy.md](web-copy.md), [assembly-instructions.md](assembly-instructions.md)).
- European Portuguese only, at `/`, for both the app and the PDF. The owner decided this on 2026-12-27, because the app only covers Portugal. It replaces the earlier plan of three languages.
- Look: modern and minimal, with a striking 3D astrolabe. See [Visual design](#visual-design).
- Footer with the author's GitHub and LinkedIn links.
- Works on a phone, by keyboard and with a screen reader. Target: WCAG 2.2 AA.

### Municipalities

All 308 municipalities (*concelhos*) of Portugal: 278 on the mainland, 11 in Madeira and 19 in the Azores. Users pick their own, so nobody has to work out which nearby city to use.

- Each entry has its official name, official code, district or island, latitude, longitude and IANA time zone.
- Coordinates are those of the municipal seat, not the centre of the municipality's area. Record the source and its licence.
- Time zones: `Atlantic/Azores` for the Azores, `Atlantic/Madeira` for Madeira and `Europe/Lisbon` for the mainland.
- Every entry of the selector shows its district or island, because some names repeat, such as Lagoa. PDF titles add it only for those, as in «Astrolábio (Lagoa, Faro): frente». The two Calhetas keep their official names: Calheta (Madeira) and Calheta de São Jorge.
- The data and its sources are described in [data/README.md](data/README.md).

### PDF

A4, vector. Ten sheets: a front cover, then nine pages numbered 1 to 9. The cover has no number and does not count, so a print dialog knows page 2 as sheet 3.

The look is that of the web page (owner's mockups, 2026-12-28): violet hairlines, labels in brackets, pale lilac in small areas only, no large solid fills, and a large page number beside a short upright rule at the bottom right. The parts, their cut lines and the 100 mm ruler stay black on white.

- Front cover: the Astrolab mark and name, the latitude, «1:1 · A4», the title very large, the municipality, one line, and the astrolabe in perspective with the plate of the municipality, over a grid of pale dots. White paper and violet-blue, drawn in vectors, readable in black and white.

1. Print settings in three large boxes, the test, the index, the two retes, materials, and the Astrolab mark and name beside the title
2. Front: mother with its hour scale, and the plate for the municipality
3. Back: altitude scale, zodiac scale, calendar scale and shadow square
4. Rete, option A: full star map, to print on transparent film
5. Rete, option B: openwork version, to print on paper or card and cut out
6. Rule and alidade
7. Illustrated assembly instructions, covering both rete options
8. Instructions, continued, and the final checks
9. Solar time to clock time table, first steps, and the Sun safety warning

The index gives, for each page, the number to type in a print dialog. Each of the nine pages shows its number at the bottom right. The file has no page labels of its own, because Acrobat may then print the wrong sheet.

The user builds one rete, not both. Page 1 explains the choice:

| | A: transparent film | B: paper cut-out |
| --- | --- | --- |
| Needs | Film, or a copy shop that prints on it | Card and a craft knife |
| Stars | More stars, with constellation lines | Fewer bright stars, each at the tip of a pointer |
| Effort | Cut one circle | Cut out every window |

Option B must stay in one piece when cut. Connect the outer ring, the ecliptic ring and the centre with strips, and attach every pointer to one of them. Start with strips at least 4 mm wide and adjust after a paper test. The graduated edge of the ecliptic must lie exactly on the ecliptic circle. Mark waste areas clearly. Both options share the same geometry and the same star positions. Polaris is on the film only: it falls 0.3 mm from the centre, under the split pin.

The instructions explain why Antares and Fomalhaut are missing: they are visible from Portugal, but lie beyond the edge of the plate.

The back, rule, alidade, throne and paper rete are specified in [parts-spec.md](parts-spec.md), with the names in Portuguese.

Every page with parts carries a 100 mm ruler, so the user can check that the print was not rescaled. The print settings must be impossible to miss on page 1, before any page with parts. On the web page they are shown in full in «Como fazer», and in short, small and muted, below the download block, so that they don't compete with it (owner's decision, 2026-12-27).

- Paper size A4, scale **100 %** ("actual size"), margins **None**. Never "fit to page".
- Print one page on plain paper first and measure the ruler. If it is not 100 mm, correct the settings before using card or film.

The owner confirmed these settings on 2026-12-27: all five pages, printed from Chrome, measured 100 mm. With Chrome's default margins, three pages had come out at 90.6 %.

Materials: card, one sheet of transparent film (option A only), glue, scissors or a craft knife, a split pin and some thread. The film must suit the printer: inkjet and laser printers need different types.

## Visual design

This section covers the web app. The PDF follows the same style, in Archivo only: see [PDF](#pdf).

### References

The owner supplied two images. They are third-party work, so they are described here and not stored in the repo. Take the principles, not the layouts or artwork.

- **Medical robotics site:** a lot of white space, oversized tight sans-serif headings, large images cropped into circles and rounded shapes, hairline dividers, small pill labels, round arrow buttons.
- **"Moss / Signal" studio site:** wide headings, small monospaced technical labels, one large 3D object per section, thin callout lines ending in small square markers, corner brackets and fine grids, a full-width black section, blue line drawings that look like scans.

### Principles

- One large visual per section, with plenty of empty space around it.
- Structure comes from hairlines, not from shadows or gradients. A thin box holds one fact or one choice.
- Technical labels show real data: latitude, plate radius, star count. No invented numbers and no decorative jargon.
- Callout lines name the real parts of the astrolabe, so the decoration also teaches.

### The plan drawing

Approved by the owner on 2026-12-28: the page reads as a technical plan, and the PDF can follow it later.

- Violet hairlines divide the page: one across between sections, one upright beside a side title. A side title is set upright, with a pale lilac band (`#e6e4fd`) behind it, and across on narrow screens.
- A very soft grid of dots (`#d3cff5`, `#2a2558` on night) lies behind drawings.
- Small labels stand in brackets, as «[ 41,15° N ]».
- Large light numerals carry the few numbers that matter.
- Boxes have a thin violet border and rounded corners, joined by short lines that end in dots.
- Line drawings in perspective are made from the drawings of the parts (`src/app/astrolabe/isometric.ts`): white and lilac solids seen from above, with violet lines. Lines too fine to be seen are left out. The PDF can use the same code.
- Movement happens once and then stops: lines and the path draw themselves, and drawings and boxes rise slightly, as they come into view. Nothing loops. Without the observer, or with `prefers-reduced-motion`, all is simply there.

### Type

| Use | Font | Notes |
| --- | --- | --- |
| Headings | Archivo, expanded width | Large, tight line height, medium weight |
| Body | Archivo, normal width | At least 16 px |
| Labels and data | IBM Plex Mono | Small capitals style, at least 12 px |

Both are under the SIL Open Font License. Serve them from the app, not from a font service, so no visitor data goes to a third party. Check the headings with the longest words, because they take a lot of room in an expanded font.

### Colour

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#FAFAFC` | Light background |
| Ink | `#12111A` | Text on light, 18.0:1 |
| Muted ink | `#5E5C70` | Secondary text on light, 6.2:1 |
| Violet blue | `#3D2BE0` | Headings, links, buttons and line drawings on light, 7.7:1 |
| Night | `#0B0A1C` | Dark section background |
| Starlight | `#F4F3FA` | Text on night, 17.7:1 |
| Lavender | `#A99DFF` | Accents and lines on night, 8.3:1 |

Decorative hairlines may be lighter. Lines that carry meaning, such as input borders, need at least 3:1.

### Imagery

The main image is a real-time 3D astrolabe, built from the project's own geometry for the chosen municipality. It is therefore accurate, unlike a stock or generated picture, and needs no image licence.

- Layers separate into an exploded view, with callouts that name each part.
- Style: glass and fine metal with violet-blue engraved lines.
- Load Three.js only after the page is usable. Show the SVG drawing until then, and keep it if WebGL is missing or fails.
- Respect `prefers-reduced-motion`: no automatic rotation. The page must work fully without the 3D view.

### Page outline

1. **First screen, light:** the header with the mark and the name, a hairline, and at the right the link «[ Aprende ]» to `/aprender`, which keeps `?place=`. It replaced the label with the municipality and latitude on 2026-12-29 ([stage-2-plan.md](stage-2-plan.md)). Over a dot grid: the title in three lines, the short description, the label «Portugal» with its callout line, and the 3D astrolabe, which is the protagonist. About one window high. On a phone: title, astrolabe, description
2. **Create, light, centred:** a short line ending in a dot leads to «Cria o teu astrolábio grátis», the municipality selector and the download button. Below, clearly apart, the print settings as four short facts: A4, 100 %, 0 and 100 mm
3. **Your astrolabe, light:** side title. The plate on the dot grid with its named points, three large numbers in boxes joined in a chain (latitude, diameter, stars), and the other facts smaller
4. **The parts, night:** one large 3D exploded view, a vertical stack seen from above at every width: the split pin at the top, then the rule, the openwork rete (solid and lilac), the body and the alidade, on a dashed axis. Names stand left and right by turns, all on the right on a narrow screen. The layers open once, when the section comes into view. A drag turns it all the way round the vertical of the screen (owner's request, 2026-12-28): half way round, the front is still at the top and the back of each part is seen. Under it, the flat drawing of each part in a thin frame. Without WebGL only the flat drawings remain
5. **Make it, light:** side title. Materials as large numerals with their full detail under them, the two retes as two boxes joined by «ou», each with its drawing, and the nine steps along a dashed path that winds three to a row, and runs straight down on a phone. Each step has a line drawing made from the parts. Then «E depois?» and the print settings in full
6. **Footer, night:** the word «Astrolab» very large, a hairline, the author and links, then the notice and credits

### Footer

- GitHub: <https://github.com/Lauriacunia>
- LinkedIn: <https://www.linkedin.com/in/lauriacunia>
- Author line: "Site construído por Laura Acuña".
- The notice and the data credits below.
- Same style: hairline dividers, monospaced labels and arrow links. Links have visible text, not only icons.

### Notice, credits and author line

Requested by the owner on 2026-12-27. All three are mandatory. The notice and credits go on the website, as readable text in the footer, not behind a link or a tooltip. Repeat both on the first and last page of the PDF, where there is room.

**Notice:**

> Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras.

**Data credits,** with links to each source and licence listed in [data/README.md](data/README.md):

> Fontes dos dados: municípios, Direção-Geral do Território (DGT), CAOP (continente, Açores, Madeira), CC BY 4.0, adaptado. Coordenadas das sedes de concelho: GeoNames, CC BY 4.0, adaptado, e Wikidata, CC0. Nomes das estrelas: IAU Working Group on Star Names, CC BY. Dados das estrelas: Hipparcos (ESA 1997; van Leeuwen 2007) e Bright Star Catalogue, via VizieR, CDS, Estrasburgo.

**Author line, on every page of the PDF:**

> Site construído com fins educativos e sem fins lucrativos por Laura Acuña · https://github.com/Lauriacunia

Print it small, with the URL as a clickable link, at least 5 mm from the edge of the paper, because pages are printed without margins. It must not touch a part, its cut lines or the ruler.

## Geometry

Stereographic projection from the south celestial pole onto the plane of the equator. The north celestial pole is the centre.

Plate axes: `+y` points up, towards the south point of the horizon. `+x` points right, towards the west. `R` is the radius of the equator, `φ` the latitude and `ε` the obliquity.

| Element | Centre | Radius |
| --- | --- | --- |
| Circle of declination `δ` | `(0, 0)` | `R·tan((90° − δ)/2)` |
| Altitude circle `a` | `(0, R·cos φ/(sin φ + sin a))` | `R·cos a/(sin φ + sin a)` |
| Azimuth circle `A` | `(R/(cos φ·tan A), −R·tan φ)` | `R/(cos φ·abs(sin A))` |
| Ecliptic, on the rete | `R·tan ε` from the centre, towards RA 18h | `R/cos ε` |

- `A` is measured from south, positive towards the west. Each circle covers both `A` and `A + 180°`. At `A = 0` it becomes the vertical line `x = 0`.
- Hour angle `H` runs clockwise from the top: `x = r·sin H`, `y = r·cos H`.
- On the rete, right ascension increases anticlockwise. Daily motion turns the rete clockwise.
- Clip the plate at the Tropic of Capricorn. Draw azimuths only above the horizon.
- The zenith is the point with `δ = φ` and `H = 0`.

The altitude, azimuth and ecliptic formulas were checked against direct spherical trigonometry at 20,000 random points, for latitudes from 32° to 43°. The largest error was below `1e-13` with `R = 1`.

### Constants

- `ε = 23.436°`
- Star epoch: 2030.0. Precession moves the stars by about 0.35° in 25 years, which is hard to notice on paper.
- Tropic of Capricorn radius: 85 mm. This gives `R = 55.796 mm` and a Tropic of Cancer radius of 36.626 mm.
- Outer edge of the mother: 95 mm radius. This leaves a 10 mm margin on each side of an A4 page.

### Reference values

These latitudes are fixed inputs for tests. They are not the final municipality data.

| Input | Latitude | Zenith from centre | Horizon centre | Horizon radius | Longest day | Shortest day |
| --- | --- | --- | --- | --- | --- | --- |
| Funchal | 32.65° | 30.52 mm | 87.08 mm | 103.42 mm | 14.150 h | 9.850 h |
| Faro | 37.02° | 27.81 mm | 73.99 mm | 92.67 mm | 14.544 h | 9.456 h |
| Lisboa | 38.72° | 26.78 mm | 69.60 mm | 89.20 mm | 14.712 h | 9.288 h |
| Porto | 41.15° | 25.34 mm | 63.85 mm | 84.79 mm | 14.968 h | 9.032 h |

Day lengths are geometric: centre of the Sun, no refraction. Almanac values are a few minutes longer.

### Clock time

```text
clock time = apparent solar time − equation of time − 4 min × longitude + UTC offset
```

Longitude is in degrees, positive towards the east, so it is negative in Portugal. The equation of time is apparent minus mean. It reaches about 16 minutes. The PDF lists the correction through the year for the chosen municipality, in winter and summer time.

## Technical decisions

| Topic | Choice | Reason |
| --- | --- | --- |
| Framework | Angular 22, static build | Matches the `ng-mates` plugin |
| Language | Portuguese text written directly in the app, `pt-PT` locale | One language needs no i18n tooling |
| Licence | MIT for the code, chosen by the owner on 2026-12-27 | Free to use and change, keeping the author's name. Fonts (OFL) and data keep their own licences, listed in [data/README.md](data/README.md) |
| PDF | jsPDF (MIT) | Draws vectors in the browser |
| Preview | SVG from the same primitives | It cannot drift from the PDF |
| Independent check | astronomy-engine (MIT), tests only | Not used by the app, so it is a real cross-check |
| 3D view | Three.js (MIT), loaded on demand | Real geometry in 3D, without slowing the first view |
| Fonts | Archivo and IBM Plex Mono (OFL), self-hosted | Match the references, with no third-party requests |
| Hosting | Vercel, connected to GitHub by the owner | No server needed |

`vercel.json` must set the build command and the output directory. The app is served at `/`, with no redirect. Confirm the output path against a real build.

**Generation time.** The PDF is made in the visitor's browser, so everything that doesn't depend on the municipality is calculated beforehand (owner's decision, 2026-12-27). On the development laptop the film rete alone takes about 2.8 s to build, and a phone can be much slower.

- Calculate at build time every page or part that is the same for all of Portugal, such as both retes. The browser calculates only what changes, such as the plate and the municipality's name and latitude.
- The precalculated drawings come from the same geometry code, through a build script. Never edit them by hand, and have a test fail if they are out of date.
- Load the PDF library, the fonts and the precalculated drawings only when they are needed, and show progress while the PDF is made.
- Measure the total time and the download size, on the laptop and on a phone.

The municipality is a query parameter with a unique slug, such as `/?place=porto`. Links can be shared and no extra routes are needed. `/aprender`, added for stage 2, is the only other route, and takes the same parameter.

## Work breakdown

Each step ends with something that can be checked.

| # | Step | Lead | Done when |
| --- | --- | --- | --- |
| 1 | Municipality and star data | `astrolabe-expert` | All 308 entries are present, every value has a source, and stars have an epoch |
| 2 | Angular project, `vercel.json` | `developer` | Build and tests pass, and the app works locally |
| 2b | Remove i18n: locales, `@angular/localize`, translation files and script, language links, Spanish and English texts. Do it after the validation of the parts and before the PDF | `developer` | One build at `/`, `lang="pt-PT"`, and no leftover translation code |
| 3 | Geometry and drawing primitives | `developer`, `tester` | The accuracy criteria below pass |
| 4 | PDF with all parts | `developer`, `tester` | Pages render, and measured sizes are correct |
| 5 | Assembly instructions in Portuguese | `astrolabe-expert` | Content is sourced, and the owner has read it |
| 6 | Interface, visual design and footer | `developer` | The owner approves the look. Works on phone and desktop, and passes accessibility checks |
| 7 | 3D astrolabe | `developer` | Matches the SVG drawing, and the page still works without it |
| 8 | Final validation | `astrolabe-expert`, `reviewer` | No serious problem is open |
| 8b | A spectacular README, in English, with the `ng-mates:awesome-readme` skill: strong cover image, live demo link, real screenshots and a photo of the assembled astrolabe, how it works with a diagram, accuracy, data credits, licences, the AI notice, and the author's GitHub and LinkedIn. Written once the design is final, so the images are real | `developer` | The owner likes it, and every link and command works |
| 9 | Real build | Owner | The physical test below is done |

## Acceptance criteria

### Accuracy

- Geometry matches the reference values within 0.01 mm.
- For every municipality, at both solstices and both equinoxes, the geometric sunrise and sunset read from the model match astronomy-engine within 2 minutes.
- Star positions match an independent calculation within 0.1°.
- The Sun's longitude on the calendar scale is within 1° of the calculated value. The leap-year cycle alone moves it by a fraction of a degree.

### PDF

- The 100 mm ruler measures 100 mm in the file, and parts that go together have matching sizes.
- Accented characters and zodiac symbols display correctly.
- No text overlaps or falls outside the printable area.
- It opens in Chrome, Firefox and a standard PDF reader.

### Physical test

The owner tests in Porto, and builds both rete options.

1. Print it, check the ruler and assemble it with only the PDF instructions.
2. Tell the time from the Sun, using the shadow, and compare it with a clock after the correction.
3. Tell the time from one bright star.
4. Write down every step that was confusing, and how far off each reading was.

An error of 15 to 30 minutes is a reasonable first expectation for a paper instrument. It is a guess to be replaced with the measured result.

## Risks

| Risk | Response |
| --- | --- |
| Star catalogue terms may limit commercial use | The project is non-commercial. Read the VizieR terms before that changes |
| The 3D view is slow on phones | Load it last, limit its detail, and keep the SVG as a fallback |
| The drawing looks good but is wrong | Independent tests, expert validation and a physical test |
| The printer rescales the page | The 100 mm ruler and clear print settings |
| Fine lines disappear or merge | Try line widths and spacing on paper early |
| Film is hard to find or unsuitable | Offer the paper cut-out rete, and name the film type needed |
| The paper rete is fragile or hard to cut | Wide strips, few stars, and an early paper test |
| Long names or texts do not fit | Check every page with the longest municipality and star names |

## Stage 2: learn to use it

Planned in [stage-2-plan.md](stage-2-plan.md), approved by the owner on 2026-12-29: a virtual astrolabe that turns, six short lessons, and challenges to try outdoors with the paper one.
