# Validation: back, throne, rule, alidade and paper rete

Date: 2026-12-27. Code: commit `810ecb4`.

**Verdict: the geometry is correct. The Porto pages are fit to print and cut.** On the parts page, cut only the thick lines: see problem 1. The remaining problems are wording and label placement.

The language scope changed to European Portuguese only during this validation, so the Spanish and English texts were not reviewed. The three languages were still measured for text fit.

## Method

The drawings were generated as SVG and read back from the files, in the three languages of that commit. The numbers include the SVG rounding to 0.001 mm. Nothing here uses a project function to check a drawing.

| Reference | Used for |
| --- | --- |
| [Hipparcos, the New Reduction](https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/311), VizieR I/311, 25 rows downloaded on 2026-12-27 | Star positions. Moved to 2030.0 with proper motion, then precessed with IAU 1976. The project used IAU 2006 |
| [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), DE441, Sun at 12:00 UT on every day from 2027 to 2034 | Calendar scale and clock time |
| Direct spherical trigonometry | Plate, ecliptic, altitudes |
| Advance widths read from the Archivo font file | Text fit |

## 1. Front, after the fixes

Porto, Vila do Porto, Bragança, Melgaço and Funchal.

| Check | Largest difference | Verdict |
| --- | --- | --- |
| Altitude circles and twilight line | 0.042° (Porto, beside the zenith) | Correct |
| Azimuth lines | 0.0012° | Correct |
| E and W ticks | 0.0003° from azimuth 90° and 270°, on the horizon | Correct, fixed |
| Altitude numbers, both columns | 0.001° | Correct, fixed |
| Azimuth numbers 30, 60, 300 and 330 | 0.05° from their line | Correct, fixed |
| Gap at azimuth 300 | Nearest line 2.0 mm from its middle in Vila do Porto and Funchal | Correct, fixed |
| Curve names, three languages | All four present, no collisions | Correct, fixed |
| Solar to clock time, 48 cases in Porto and Vila do Porto | 0.92 s against JPL | Correct |
| Skipped and repeated clock hours, three zones | Same rule in every zone | Correct, fixed |

## 2. Back

| Check | Result | Verdict |
| --- | --- | --- |
| Altitude scale | 181 ticks, largest error 0.0005°. Numbers 0 to 90 on the right ticks | Correct |
| Zodiac scale | 360 degrees, largest error 0.0005°. Aries at the top, anticlockwise | Correct |
| Calendar scale against the eight-year mean from JPL | 365 days, largest error 0.0032° | Correct |
| Calendar scale against each year, 2027 to 2034, at 12:00 UT | Largest 0.41° (19 December). Limit 1° | Correct |
| Day tick lengths and numbers | All on the right date | Correct |
| Shadow square | 12 equal parts on each side, numbers on the right ticks | Correct |
| Front and back outlines | Identical, and symmetrical about the vertical axis, so they match back to back | Correct |

## 3. Throne, rule, alidade and vanes

| Check | Result | Verdict |
| --- | --- | --- |
| Throne | Top at 125 mm, hole of 2.5 mm radius at (0, 115), on the axis of the pin | Correct |
| Balance marks | 0, ±1.83 and ±3.67 mm: 0°, 0.5° and 1° | Correct |
| Rule and alidade edge | On `y = 0`, through the pin. Tips at 89.5 mm: past the ticks (88.4), inside the disc (95) | Correct |
| Declination scale | 124 ticks, largest error 0.0009°, numbers right on both arms | Correct |
| Vane strips | 9 × 44 mm, folds at 8, 22 and 36 mm | Correct |
| Sight points | 8 mm above the alidade on both vanes, 5 mm below the edge, so the sight line is parallel to it | Correct |
| Printed face after folding | Outwards on both walls, so the target is visible | Correct, by reasoning |
| 100 mm ruler, five pages | 100.000 mm in the file | Correct |

## 4. Paper rete

| Check | Result | Verdict |
| --- | --- | --- |
| 23 pointers, Pollux notch and Regulus dot | Largest error 0.0010°, or 0.0007 mm. Limit 0.1° | Correct |
| Same place as on the film | No difference | Correct |
| Ecliptic graduation | 360 divisions, largest error 0.0007° | Correct |
| Sign order | Aries first, anticlockwise, none mirrored | Correct |
| One piece | One group of 6,520 mm² on a 0.25 mm grid | Correct |
| Width of the frame | Still one group after removing 1.6 mm from every edge, so its connections are at least 3.2 mm wide | Correct |
| Openings and × marks | 11 openings. 177 marks, none on card that stays | Correct |

The three recent choices:

- **Regulus dot, 0.7 mm: keep.** The part that remains is easy to see. Reading at the edge beside it adds 0.47° in declination. It touches the ticks next to 150°, but the long 150° line stays visible.
- **No axis line under 1 mm: keep.** Altair would have had 0.86 mm. The line helps only on long pointers.
- **Smaller signs: keep.** All are recognisable and at least 0.6 mm from the cuts. Virgo is tight between Regulus and Denebola, but touches neither name. Check it on paper.

## 5. Sky on 2027-01-15 at 21:00, Porto

The paper rete was turned by the calculated sidereal time (4.0984 h). Altitudes were compared with positions calculated for that date, without refraction. Largest difference over 25 stars: **0.04°**. All 25 are on the correct side of the horizon.

| Star | Read | Calculated | Star | Read | Calculated |
| --- | --- | --- | --- | --- | --- |
| Capella | 75.95° | 75.99° | Sirius | 21.19° | 21.21° |
| Aldebaran | 64.48° | 64.49° | Regulus | 6.99° | 7.03° |
| Betelgeuse | 48.23° | 48.25° | Alphard | 1.06° | 1.10° |
| Rigel | 38.12° | 38.13° | Vega | −2.86° | −2.87° |
| Procyon | 30.17° | 30.20° | Altair | −17.89° | −17.92° |

### Worked example: the time from Betelgeuse

This follows the steps of a user, with readings rounded as a user would. It was calculated, not done with a paper instrument.

1. Measure Betelgeuse in the south-east: 48° (true altitude 48.25°).
2. On the back, 15 January gives Capricorn 25.5°.
3. On the front, turn the rete until the tip of Betelgeuse is on the 48° circle, on the **east** side.
4. Put the rule on Capricorn 25.5°. It shows 20:14, apparent solar time.
5. Add 9.4 min for the equation of time and 34.4 min for the longitude. Winter time adds nothing.
6. Result: **20:58, which is 1.9 min early.**

If the altitude is wrong by 1°, the result is 5.9 min late or 9.3 min early. Sirius, Procyon and Alpheratz give errors from 1.0 to 1.6 min when read to the nearest degree, and up to 9.4 min with 1° of error. This supports the plan's guess of 15 to 30 minutes for a real reading.

## 6. Labels

- **Paper rete: not ambiguous.** The name Alphecca is centred over its own pointer, and Rasalhague over the next. Pollux is beside its notch, with no other star near it. The instructions must explain that Pollux is the bottom of the notch.
- **Film rete: two weak labels.** The name Pollux is 2.79 mm from both Pollux and Castor. Alphecca is 1.19 mm from δ CrB and 1.54 mm from its own star. Alphecca is by far the brightest there, so Pollux matters more.

## 7. Portuguese text

Sources opened on 2026-12-27: the [Priberam dictionary](https://dicionario.priberam.org/) and [*Dois Astrolábios*, University of Coimbra](http://mat.uc.pt/~helios/Mestre/Guia/G01astro.htm).

| Term | Finding |
| --- | --- |
| [Sírio](https://dicionario.priberam.org/s%C3%ADrio), [Pólux](https://dicionario.priberam.org/p%C3%B3lux) | Verified as star names. Use them instead of *Sirius* and *Pollux* |
| [Arcturo](https://dicionario.priberam.org/arcturo), [Régulo](https://dicionario.priberam.org/r%C3%A9gulo), [Espiga](https://dicionario.priberam.org/espiga), [Polar](https://dicionario.priberam.org/polar) | Verified, already in use |
| [Gémeos](https://dicionario.priberam.org/g%C3%A9meos), [Caranguejo](https://dicionario.priberam.org/caranguejo) | Verified as signs |
| [Trópico de Câncer, Trópico de Capricórnio](https://dicionario.priberam.org/tr%C3%B3pico), [Equador](https://dicionario.priberam.org/equador) | Verified in the astronomical sense |
| [Pínula](https://dicionario.priberam.org/p%C3%ADnula) | Verified: the plate at each end of the alidade. Also in the Coimbra page. *Mira* has no such sense in Priberam, but beginners understand it |
| [Cartolina](https://dicionario.priberam.org/cartolina) | Verified: thick, smooth paper. Better than *cartão* for a sheet that goes through a printer |
| Aranha, Régua (as a part), Quadrado das sombras, Crepúsculo astronómico | Could not verify. Keep |
| Prócion, and the stars marked unverified in `names.ts` | Could not verify. Keep the current forms |

Month abbreviations and the other signs are correct. No Brazilian forms were found.

Replacement text for `testing.ts`:

| Line | Replacement |
| --- | --- |
| 48, warning | Nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada. |
| 86, vanes | No change: Orifício, Alvo |
| 88, 92, titles | No change for Porto |
| 89, front | Imprima em tamanho real (100 %) e confirme que a escala de 100 mm está certa. Recorte apenas pelo contorno exterior e pelo furo de suspensão. |
| 93, back | Imprima em tamanho real (100 %). Cole costas com costas com a frente, com um cartão rígido no meio e os furos de suspensão alinhados. |
| 96, film title | No change |
| 97, film | Imprima em tamanho real (100 %) em película transparente própria para a sua impressora. Recorte pelo círculo exterior. |
| 100, paper title | Astrolábio do Porto: aranha de cartolina |
| 102, paper | Imprima em tamanho real (100 %) em cartolina. Recorte primeiro as aberturas marcadas com × e, no fim, o círculo exterior. |
| 105, parts title | Astrolábio do Porto: régua, alidade e pínulas (miras) |
| 106, parts | Recorte só pelas linhas grossas, incluindo os dois losangos, e dobre pelas tracejadas. Os retângulos finos da alidade são para colar, não para cortar. Faça furos de 1 mm nos dois círculos da tira «Orifício». |

The warning follows line 106, as now. "Astrolábio do Porto" works only for Porto: other places need *de*, *da* or *dos*. For the app, use a form without a preposition, such as "Astrolábio (Lisboa): frente".

## Problems

1. **Medium: the parts page can make people cut the glue marks.** `testing.ts:106` says to cut along the solid lines, but the glue rectangles, ticks and pin marks are solid too. Fix: the text above.
2. **Low: two Portuguese star names.** `data/names.ts`: use `Sírio` for 32349 and `Pólux` for 37826.
3. **Low: film labels Pollux and Alphecca**, see section 6. `film-rete.ts:226` lets paper stars take a place that is not clearly their own. The shorter name Pólux improves it: 2.59 mm from its star, 3.07 mm from Castor.
4. **Low: the plate's edge looks like a cut line.** `front.ts:335` draws the Tropic of Capricorn with the `edge` style, 0.35 mm, the same as the outline. Fix: use `tropic`. Until then, cut only the outer outline.
5. **Low: the warning could be more precise.** `testing.ts:48` is correct and safe, but does not say that the light is projected. Fix: the text above.
6. **Low: `unverified` flags.** In `data/names.ts`, remove `pt-PT` from Gémeos, both tropics and the equator.

## Not verified

- Anything physical: legibility, strength of the tips, folding, balance and real reading errors.
- The final fonts in a PDF. Text fit used the real Archivo widths, with an estimated letter height.
- Portuguese star names in the bulletins of the Observatório Astronómico de Lisboa: its certificate has expired, so they were not opened.
