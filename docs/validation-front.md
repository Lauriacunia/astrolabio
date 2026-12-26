# Validation: front plate and film rete

Date: 2026-12-26. Code: commit `423d988`.

The problems listed below were fixed in the commit that adds this file. Elnath and Alnilam still have no name on the film, because no clear spot fits them. The fixes have tests, but have not had a second independent validation.

Results marked **(before restart)** were measured earlier the same day, on uncommitted files whose code is identical to this commit. The others were measured on the commit itself.

## Method

The drawings were generated as SVG and read back from the file, so the numbers include the SVG rounding to 0.001 mm. Points sampled along each line were turned into 3D directions by inverting the stereographic projection, then compared with direct spherical trigonometry. No project function was used to check a drawing.

| Place | Why | Latitude | Longitude |
| --- | --- | --- | --- |
| Porto | Reference city | 41.1485° | −8.6110° |
| Funchal | Madeira, low latitude | 32.6510° | −16.9085° |
| Faro | Southernmost mainland municipal seat in the data | 37.0187° | −7.9272° |
| Melgaço | Northernmost seat in the data | 42.1134° | −8.2602° |
| Corvo | Azores | 39.6722° | −31.1113° |
| Lajes das Flores | Azores, westernmost of these | 39.3774° | −31.1785° |

## Front plate, all six places (before restart)

| Check | Expected | Measured | Largest difference | Verdict |
| --- | --- | --- | --- | --- |
| Horizon, altitude circles and twilight line | −18°, 0°, 5° to 85° every 5° | All 19 present | Porto 0.042°, Corvo 0.027°, Faro 0.013°, Lajes 0.011°, Melgaço 0.008°, Funchal 0.006° | Correct |
| Azimuth circles | Every 15°, meridian apart | 11 circles, 15° to 165° | 0.0012° on the sky | Correct |
| Extent of azimuth lines | Horizon to 80° | −0.001° to 80.001° | 0.001° | Correct |
| Hour ticks | 288, one every 1.25° | 288 | 0.0004° | Correct |
| Hour numerals | 24, noon at the top, clockwise | 24 | 0.0002° | Correct |
| Altitude numbers | On their circle | On their circle | 0.001° | Correct |
| Equator, Tropic of Cancer | 55.796 mm, 36.626 mm | 55.796 mm, 36.626 mm | 0 at 0.001 mm | Correct |
| Tropic of Capricorn, outer edge | 85 mm, 95 mm | 85.000 mm, 95.000 mm | 0 at 0.001 mm | Correct |
| Orientation | S top, N below, E left, W right | S (0, 80), E x = −78 to −80, W x = +78 to +80 | None | Correct side, but see problem 1 |

Day length, where the drawn horizon meets each declination circle. Hours, drawn / calculated from `cos H = −tan φ tan δ`:

| Place | December solstice | Equinox | June solstice |
| --- | --- | --- | --- |
| Porto | 9.032 / 9.032 | 11.999 / 12.000 | 14.969 / 14.968 |
| Funchal | 9.850 / 9.850 | 12.001 / 12.000 | 14.150 / 14.150 |
| Faro | 9.456 / 9.456 | 12.001 / 12.000 | 14.544 / 14.544 |
| Melgaço | 8.924 / 8.924 | 11.998 / 12.000 | 15.078 / 15.076 |
| Corvo | 9.190 / 9.190 | 11.998 / 12.000 | 14.806 / 14.810 |
| Lajes das Flores | 9.221 / 9.221 | 12.001 / 12.000 | 14.781 / 14.779 |

Largest difference: 0.004 h, or 14 s, mostly from the sampling step. Verdict: correct.

## Film rete (before restart)

| Check | Expected | Measured | Largest difference | Verdict |
| --- | --- | --- | --- | --- |
| Ecliptic circle | Centre (24.187, 0), radius 60.813 mm | The same | 0 at 0.001 mm | Correct |
| Ecliptic divisions | 360, one per degree of longitude | 360 | 0.0007° in longitude and in latitude | Correct |
| 0° Aries | On the equator, at RA 0h: (0, 55.796) | (0.0, 55.8) | None | Correct |
| Solstices | 90° at x = −36.626, 270° at x = +85 | −36.63 and 85.00 | None | Correct |
| Sign order | Aries first, anticlockwise | All 12 in order, each centred inside its own 30° | None | Correct |
| Star dots | 330 catalogue positions | 330 dots | 0.0007 mm | Correct |
| 24 `paper` stars | J2000 places and proper motions entered separately, precessed to 2030 with IAU 1976 | Drawn dots | 0.0010° (Alkaid) | Correct, tolerance 0.1° |
| Overlay, Porto, 2027-01-15 21:00 | Clockwise by sidereal time, 4.0984 h = 61.475° | `rotate(61.475)` | None at 0.001° | Correct |

The J2000 star values were typed from memory of standard catalogues, not downloaded. The other 306 stars were compared only with the catalogue file.

## Sun and clock time (before restart)

The Sun was compared with astronomy-engine at 12:00 UT on all 2,922 days from 2025 to 2032.

| Check | Largest difference | Tolerance | Verdict |
| --- | --- | --- | --- |
| Apparent longitude | 0.0090° | 0.01° | Correct |
| Declination | 0.0032° | 0.01° | Correct |
| Equation of time | 2.27 s | 6 s | Correct |
| Range of the equation of time | −14.20 min (February) to +16.47 min (November) | About 16 min, apparent minus mean | Correct sign and size |

Solar to clock time was recalculated in Python from the plan's formula, with the equation of time from astronomy-engine and time zones from Python's `zoneinfo`. It covered the six places, every day of 2027 and 2028, at nine solar times from 0:15 to 23:45.

- 39,474 conversions, including every change of summer time in both years. Largest difference: 1.9 s. Verdict: correct.
- The 2027 changes fall at 01:00 UTC on 28 March and 31 October in all three zones. The Azores go from UTC−1 to UTC and back. Madeira and the mainland go from UTC to UTC+1 and back.

## Sunrise and sunset

Method: hour angle at which the horizon meets the Sun's noon declination, against astronomy-engine's search for the Sun's centre at altitude 0. 2027, both solstices and both equinoxes. The formula used here is the one that the drawn horizon matches within 14 s in the table above.

| Place | Largest difference | Almanac minus geometric, largest |
| --- | --- | --- |
| Porto | 25.5 s | 5.2 min |
| Funchal | 20.3 s | 4.5 min |
| Faro | 22.9 s | 4.8 min |
| Melgaço | 26.2 s | 5.3 min |
| Corvo | 24.5 s | 5.1 min |
| Lajes das Flores | 24.3 s | 5.0 min |

Verdict: correct, tolerance 2 min. The worst case is always the September equinox, when the declination changes fastest. The last column is refraction and the solar radius, which the instructions must mention.

## Clock hours that do not exist or happen twice

`clockToUtc`, 2027. Verdict: inconsistent between time zones, see problem 3.

| Clock time | Zone | Returned UTC | Meaning |
| --- | --- | --- | --- |
| 28 March 01:30, does not exist | Lisbon, Madeira | 01:30 | 02:30 local, one hour later |
| 28 March 00:30, does not exist | Azores | 00:30 | 23:30 local on 27 March, one hour earlier |
| 31 October 01:30, happens twice | Lisbon, Madeira | 01:30 | The second one, winter time |
| 31 October 00:30, happens twice | Azores | 00:30 | The first one, summer time |

## Review of the Porto drawings

The front, the film rete and the overlay for 2027-01-15 21:00 were rendered to PNG and read as a user would. Liberation Sans stood in for Archivo, so letter shapes and widths will change.

- The overlay shows a correct January evening: Orion in the south-east, Capella near the zenith, Vega at the northern horizon. Five star altitudes printed by the review script differ from astronomy-engine by at most 0.03°.
- All 12 zodiac signs are recognisable, in the right order, and none is mirrored.

### Problems

1. **Medium: E and W are not at east and west.** On the Porto plate they sit beside azimuths 116.4° and 243.6°. The horizon points at 90° and 270° are at (∓55.80, 0) mm, where it crosses the equator and the 6h and 18h line. The labels follow the plate's edge, which the horizon reaches 28.2° (Funchal) to 32.4° (Melgaço) south of east and west. A reader would take the wrong direction for sunrise. Fix: put them just below the horizon at (∓55.80, 0).
2. **Low: no altitude numbers in the southern half.** They run only from the northern horizon to the zenith, but the Sun and most stars are read towards the south. Fix: repeat them south of the zenith.
3. **Low: `clockToUtc` treats the Azores differently** in the two hours above. Fix: choose one rule and test it. It does not affect solar to clock conversion.
4. **Low: unlabelled lines.** Nothing names the twilight line, the equator or the tropics. Azimuth lines have no numbers. Name them on the plate or in the instructions.
5. **Low: star names.** Elnath (1.65), Alnilam (1.69) and Menkalinan (1.90) are inside the label limit of 2.1 but have no name, for lack of room. Schedar, Alphecca and Markab are on the paper rete but unnamed on the film. The names of Almach, Aldebaran and Arcturus sit 8 to 12 mm from their star, measured to the middle of the name.
6. **Low: decimal comma.** The review script writes `41.15° N`. Portuguese and Spanish need `41,15° N`, so the app must format the number by language.

## Not checked

- Legibility at real size on paper or film.
- The 306 stars that are not on the paper rete, against anything other than the catalogue file.
- The Sun against a source other than astronomy-engine, which the project's own tests also use.
