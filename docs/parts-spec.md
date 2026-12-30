# Parts specification

The specification of the back, the rule, the alidade, the throne and the paper rete, which are built. For the front plate and the film rete, see [validation-front.md](validation-front.md). The scope is in [plan.md](plan.md).

**Conventions.** Lengths are millimetres. Each part has its own axes, seen from its printed side, with the origin at the pin, `+x` right and `+y` up. "Direction" means the angle anticlockwise from `+x`, as in `primitives.ts`. `R = 55.796` is the radius of the equator. Text sizes are font sizes (em). Values are rounded for reading: the code must calculate them, not copy them.

Dimensions, layouts and text sizes are design choices unless a formula or a source is given. They need a paper test.

## 1. Back of the mother

### Alignment with the front

- Outline: the 95 mm disc and the throne of section 3, the same as the front. Print it unmirrored.
- The throne is at the top on both sides, above 12h (noon) on the front.
- Glued back to back, up stays up and left and right swap: the front point `(x, y)` is behind the back point `(−x, y)`. East on the plate, at the left of the front, is behind the right half of the back.
- Mark the centre exactly as on the front: a 1.2 mm radius circle with a cross. The suspension hole has a small cross at its centre on both sheets. To align them, glue the back to the card first, push one pin through the centre and another through the suspension hole, and pass both pins through the same points of the front.

### Rings

| Radius | Content |
| --- | --- |
| 95 | Edge, cut line |
| 91.7 | Altitude numbers, size 3.4, upper half only |
| 85 to 88.4 | Altitude ticks, upper half only |
| 85 | Circle: base of the altitude scale, outside of the zodiac ring |
| 82.2 | Zodiac symbol and name, size 3 |
| 78.6 | Zodiac degree numbers, size 2.2 |
| 74 to 77 | Zodiac ticks |
| 74 | Circle shared by the zodiac and the calendar |
| 74 down to 71 | Calendar ticks |
| 69.6 | Day numbers, size 2.2 |
| 65.4 | Month abbreviation, size 3.2 |
| 62 | Circle: inside of the calendar ring |
| Under 62 | Shadow square in the lower half, Sun warning in the upper half |

Text follows its circle. As on the front, turn text in the lower half so that none reads upside down. Centre each number on its tick.

### Altitude scale

- Two quadrants. 0° is at directions 0° and 180°, and both rise to 90° at the top. Altitude `a` is at `(±r·cos a, r·sin a)`.
- Ticks go outwards from radius 85: 1.2 mm every 1°, 2.2 mm every 5°, 3.4 mm every 10°. That is 181 ticks, 1.48 mm apart.
- Numbers every 10°: 0 to 80 on each side, and one 90. The lower half of this ring stays blank.

### Zodiac scale

- Ecliptic longitude `λ` is at direction `90° + λ`: 0° Aries at the top, running anticlockwise. Cancer starts at the left, Libra at the bottom and Capricorn at the right. This is the direction of the rete, so the reader meets the signs in the same order on both sides. The starting point is a design choice.
- 360 ticks outwards from radius 74: 1 mm every 1°, 1.8 mm every 5°, 3 mm every 10°. A line from 74 to 85 every 30° separates the signs.
- Numbers 10 and 20 inside each sign. Write no 0 or 30: the line marks them.
- In the middle of each sign, its symbol from `zodiac-signs.ts` and its name.

### Calendar scale

- A date is drawn at the ecliptic longitude of the Sun on that date, so its direction is `90° + λ(date)`. The days are therefore not evenly spaced: from 0.953° in early July to about 1.02° in early January. The one larger step, 1.255°, is from 28 February to 1 March.
- **Convention:** `λ(date)` is the circular mean of the Sun's apparent longitude at 12:00 UT on that date in the eight years 2027 to 2034. They contain two complete leap-year cycles. Average the sines and cosines, not the angles.
- 365 day ticks inwards from radius 74: 1 mm for each day, 1.8 mm for days 5, 15 and 25, 3 mm for days 10, 20 and 30.
- 29 February has no tick. Use the middle of the gap between 28 February and 1 March: the error is 0.02°.
- A month starts halfway between the last tick of the previous month and its own first tick. Draw that line from 74 to 62.
- Numbers 10 and 20 in each month. The abbreviation, from section 5, goes in the middle of the month.

Expected Sun longitude:

| Month | 1st | 15th |
| --- | --- | --- |
| January | 280.99° (Capricorn 10.99°) | 295.25° (Capricorn 25.25°) |
| February | 312.54° (Aquarius 12.54°) | 326.72° (Aquarius 26.72°) |
| March | 341.07° (Pisces 11.07°) | 355.07° (Pisces 25.07°) |
| April | 11.93° (Aries 11.93°) | 25.70° (Aries 25.70°) |
| May | 41.29° (Taurus 11.29°) | 54.84° (Taurus 24.84°) |
| June | 71.18° (Gemini 11.18°) | 84.57° (Gemini 24.57°) |
| July | 99.84° (Cancer 9.84°) | 113.19° (Cancer 23.19°) |
| August | 129.42° (Leo 9.42°) | 142.84° (Leo 22.84°) |
| September | 159.23° (Virgo 9.23°) | 172.83° (Virgo 22.83°) |
| October | 188.49° (Libra 8.49°) | 202.31° (Libra 22.31°) |
| November | 219.24° (Scorpio 9.24°) | 233.29° (Scorpio 23.29°) |
| December | 249.46° (Sagittarius 9.46°) | 263.68° (Sagittarius 23.68°) |

The table uses astronomy-engine. The low-precision series of the *Astronomical Almanac* agrees within 0.003° on all 365 dates. Against the real years 2027 to 2034:

| Sun at | Largest error | When |
| --- | --- | --- |
| 12:00 UT | 0.41° | 21 December 2027 |
| Any hour of the day | 0.92° | 23 December 2027, 00:00 UT |

Both are inside the 1° limit of the plan.

### Shadow square

- Three sides of a square centred on the pin: `(−40, 0)`, `(−40, −40)`, `(40, −40)`, `(40, 0)`. A second line 5 mm inside, at 35, closes the band. The corners are 56.57 mm from the centre, inside the calendar ring.
- Each side from the axis to a corner has 12 equal parts of 3.333 mm. Ticks go inwards from the outer line: 2 mm, or 5 mm for 3, 6, 9 and 12. Numbers 3, 6 and 9, size 2.2, sit beside their tick in the band. One 12 marks each corner.
- With the alidade at altitude `a`, its lower end crosses:
  - the bottom side at `k = 12/tan a` parts from the vertical axis, when `a ≥ 45°`
  - a vertical side at `k = 12·tan a` parts from the horizontal axis, when `a ≤ 45°`
- Meaning: on the bottom side, a stick 12 units high casts a horizontal shadow `k` units long. On a vertical side, `height = distance × k/12`.
- Checks: 30° gives 6.93 on a vertical side, 45° gives the corner, 60° gives 6.93 on the bottom side.

### Warning

In the upper half, inside radius 62 and clear of the hub, print the Sun warning in Portuguese: "Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada."

## 2. Rule and alidade

The rule turns on the front, over the rete. The alidade turns on the back and carries the sights. Both have the same outline, so one function can build both.

### Outline

- The **fiducial edge** is the straight line `y = 0` from `(−89.5, 0)` to `(89.5, 0)`. It passes exactly through the pin centre. All readings use this edge, never the middle of the strip.
- The body is below the edge, 10 mm wide.
- A hub of radius 10 around the pin interrupts the visible edge from `x = −10` to `x = 10`. Nothing is read there.
- Cut path: `(10, 0)`, `(89.5, 0)`, `(79.5, −10)`, `(−79.5, −10)`, `(−89.5, 0)`, `(−10, 0)`, then the half circle over the top through `(0, 10)` back to `(10, 0)`.
- The tips end at 89.5: past the ticks, which end at 88.4, and just short of the numbers.
- Mark the pin hole as on the other parts: a 1.2 mm radius circle and a cross. A hole 0.5 mm off moves a reading by up to 0.3° at the scale and by more near the centre. Pierce it with a needle first and widen it only as far as the pin needs.
- Print one part name on each body, clear of the scale: "Rule" and "Alidade", translated.

### Declination scale, on the rule only

Declination `δ` is at the distance `R·tan((90° − δ)/2)` from the pin, along the fiducial edge. Draw it on both arms, mirrored, with the numbers upright on both.

| δ | Distance | δ | Distance |
| --- | --- | --- | --- |
| −23.436° | 85.00 | 30° | 32.21 |
| −20° | 79.69 | 40° | 26.02 |
| −10° | 66.50 | 50° | 20.31 |
| 0° | 55.80 | 60° | 14.95 |
| 10° | 46.82 | 65° | 12.37 |
| 20° | 39.07 | 70° | 9.84, under the hub: do not draw |

- Ticks go down from the edge: 1.5 mm every 1° from −23° to 30°, where they are at least 0.65 mm apart. Every 5° from −20° to 65°, 2.5 mm. Every 10° from −20° to 60°, 3.5 mm with a number, size 2.2, centred at `y = −5.2`.
- A 3.5 mm tick at −23.436° marks the edge of the rete. Give it no number.
- Write negative numbers with a minus sign (U+2212), not a hyphen.

To read a declination, turn the rule until the edge touches the star or the Sun's place on the ecliptic. On the Sun's place, the same edge shows the apparent solar time on the outer ring. On a star it shows that star's hour angle, which is not the time.

### Sighting vanes, on the alidade only

Two separate strips, glued on and folded up. Cutting tabs out of the alidade itself would leave only thin strips of card beside each opening.

- Each strip is 9 mm wide and 44 mm long. Fold lines cross it at 8, 22 and 36 mm. The two ends are glue tabs, which fold outwards as feet. The middle, between the folds at 8 and 36 mm, folds into a double wall 14 mm high. Only the wall is glued to itself.
- Glue them on the body between `y = −9.5` and `y = −0.5`, with the wall at `x = 60` and `x = −60`. Print the outline of the glue tabs there, from 52 to 68 mm on each side.
- Sight points are on the centre line of the strip, 8 mm above the alidade: at 16 and 28 mm along the strip.
- **Pinhole vane**, at `x = 60`: a 1 mm hole through both layers at the sight points.
- **Target vane**, at `x = −60`: no hole. Print a cross with circles of 1 mm and 2 mm radius at both sight points, so the vane works either way round.
- Notch, for the night only: at the 22 mm fold, a diamond 3 mm wide and 4 mm long, which becomes a V 2 mm deep in the top of the wall. The reader cuts it after folding the strip, when it is a triangle on the fold, so the note on the page must not ask for it earlier. Sight a star along the two notches.

The sight line runs from `(60, −5)` to `(−60, −5)`: parallel to the fiducial edge, so it adds no error. If one hole is 1 mm off, the altitude is wrong by 0.48°. The Sun is 0.53° wide, so the spot is about 1.1 mm plus the size of the hole.

### Reading the Sun's altitude

Safety: **never look at the Sun through the sights or along the alidade.** Look only at the shadow or at the spot of light on the target vane. Repeat this next to the steps.

1. Hold the astrolabe by the thread and let it hang freely.
2. Turn it until the Sun lights it edge-on and both faces are in grazing light. The pinhole end of the alidade is on the Sun's side.
3. Turn the alidade until the shadow of the pinhole vane covers the target vane and the spot of light falls on the cross.
4. Read the altitude where the upper end of the fiducial edge crosses the scale.
5. Turn the astrolabe to face the other way, so that the Sun is on the side of the other altitude quadrant. Move the alidade until its pinhole end points towards the Sun again, and measure. Average the two values. Half their difference is the tilt error of section 3. Work quickly: the Sun can climb 1° in about 5 minutes.

For a star, hang it the same way and sight along the notches. This is for stars only, at night.

## 3. Throne and suspension

### Shape

- The throne is part of the outline of both mother sheets and of the stiff board between them. It is not a separate piece: a glued joint would be the weakest point.
- It is symmetrical about `x = 0`, so it matches when the back is turned over.
- Outline: leave the 95 mm circle at `(±25, 91.65)`. Straight lines go to `(±8.66, 119.99)`, where they touch a circle of radius 10 centred on `(0, 115)`. That circle closes the top, at `y = 125`.
- Hole: centre `(0, 115)`, radius 2.5. This leaves 7.5 mm of card all round.
- Under the throne the 95 mm circle is not a cut line. Draw that arc with the `dial` style.
- **Change to finished code:** `front.ts` now draws the whole 95 mm circle as `edge`. It needs the same outline as the back.

### Page

| Item, on A4 (210 × 297) | From the left | From the top |
| --- | --- | --- |
| Disc centre | 105 | 142 |
| Disc | 10 to 200 | 47 to 237 |
| Top of the throne | 95 to 115 | 17 |
| 100 mm ruler, with its numbers | 55 to 155 | 250 to 260 |
| Page title and notes | 10 to 200 | 265 to 290 |

Nothing is printed within 5 mm of the paper edge. The front and the back use the same positions. The paper rete page uses the same centre and ruler.

### Reinforcement

- Glue the sheets to both sides of a stiff board, 1.5 to 2 mm thick, cut to the full outline with the throne.
- Before making the hole, put clear tape or a punched-hole reinforcement ring over it on both sides.
- Thread: a closed loop about 100 mm long, tied so that it slides freely in the hole. Hold the loop, not the throne.

### Does it hang true?

In a round hole the thread settles directly above the hole centre, so the centre of mass must lie on the line `x = 0`. If it is 1 mm to one side, the astrolabe tilts by 0.50°.

- Print three marks at the bottom edge of both sides: a long one at `(0, −95)`, and short ones at `x = ±1.83` and `±3.66`. They mean 0°, 0.5° and 1° of tilt.
- Test with every part mounted. Hang a second thread with a small weight from the same hole. It must cross the pin and the long mark.
- If it crosses beyond the first short mark, that side is too heavy. Stick a small piece of card to the other side until the thread is central.
- The rete and the alidade shift the balance a little when they turn: about 0.17° and 0.08°, estimated for 300 g/m² card (double for the alidade) and a 34 g mother. That is within the 0.5° mark.

## 4. Paper cut-out rete

Same axes, projection and star positions as the film rete. Right ascension 0h is at the top. The part is one piece of card: a frame, plus one pointer for each star.

### Frame

| Part | Shape |
| --- | --- |
| Outer ring | Between radius 81 and 85, centred on the pin |
| Ecliptic ring | Centre `(24.187, 0)`, between radius 54.413 and 60.813. The outer edge is the ecliptic circle and carries the graduation, so the plate can be read right beside it (see the correction below) |
| Hub | Radius 8, with the 1.2 mm radius pin mark |
| Long strips | 4 mm wide, centred on straight lines from the pin to the outer ring, in directions 21°, 68°, 187°, 282° and 344° |
| Short strips | 4 mm wide, on the lines in directions 140° and 222°, from the ecliptic ring to the outer ring only |
| Filler | The area between the ecliptic circle and radius 81, for directions from −38.06° to 38.06° |

- **Correction, 2026-12-29:** the plate can't be read beside the graduated edge all year. The card covers it from 17 November to 25 January, so the time can't be read by the Sun with rete B then ([lessons-method.md](lessons-method.md#the-card-rete-in-winter)). PDF page 1 and the web page say so.
- The strip directions were chosen to clear all 24 stars and to keep the pointers short.
- The two rings touch at `(85, 0)`, the place of 270° (0° Capricorn). Beside it, the gap between them is too narrow to cut. The filler closes it wherever it is under 3 mm wide.
- The graduation, signs and 30° lines are those of the film rete: a 6.4 mm band, with ticks starting on the outer edge. The signs are smaller, 3.6 mm, and centred 3.7 mm inside it, so that they stay at least 0.8 mm from every cut.
- Do not draw the equator or the constellations.

### Pointers

- A pointer is an isosceles triangle. **Its apex is exactly the star.** Its axis is the shortest line from the star to the edge of its parent part, and the base is centred on the foot of that line.
- Base width: 4 mm, or 6 mm if the pointer is 10 mm or longer.
- Extend the base 1 mm into the parent with a rectangle of the same width. On a curved edge the triangle alone would leave a gap. On the hub, which curves sharply, let the sides of the triangle carry straight on for that 1 mm instead, or the rectangle shows as a step.
- Do not print a dot at the tip, because it would hide the point. Print a thin line along the axis, from the foot to 3 mm before the tip. Leave it out where less than 1 mm of line would remain (Vega, Alkaid, Denebola and Altair).

| Star | Tip | Attached to | Foot | Length | Base |
| --- | --- | --- | --- | --- | --- |
| Alpheratz | (−1.42, 32.67) | Strip 68° | (9.29, 28.34) | 11.55 | 6 |
| Schedar | (−3.06, 16.40) | Strip 68° | (3.41, 13.79) | 6.98 | 4 |
| Diphda | (−14.96, 75.07) | Outer ring | (−15.83, 79.44) | 4.45 | 4 |
| Hamal | (−19.47, 30.89) | Ecliptic, inner edge | (−20.23, 31.43) | 0.94 | 4 |
| Mirfak | (−15.93, 12.62) | Hub | (−6.27, 4.97) | 12.33 | 6 |
| Aldebaran | (−38.96, 14.63) | Ecliptic, outer edge | (−35.06, 13.73) | 4.00 | 4 |
| Rigel | (−63.19, 12.29) | Outer ring | (−79.51, 15.46) | 16.62 | 6 |
| Capella | (−22.17, 4.02) | Strip 187° | (−21.60, −0.64) | 4.69 | 4 |
| Betelgeuse | (−49.00, 0.68) | Strip 187° | (−48.44, −3.93) | 4.65 | 4 |
| Sirius | (−73.54, −15.12) | Outer ring | (−79.34, −16.31) | 5.93 | 4 |
| Procyon | (−46.14, −21.73) | Strip 222° | (−37.62, −31.18) | 12.72 | 6 |
| Pollux | (−29.96, −15.12) | Ecliptic, notch in the inner edge | (−28.22, −14.64) | 1.80 deep | 4 |
| Alphard | (−39.83, −51.47) | Strip 222° | (−46.26, −44.34) | 9.60 | 4 |
| Regulus | (−20.94, −40.20) | Ecliptic, printed mark | (−21.22, −40.46) | 0.38 from the edge | None |
| Dubhe | (−3.32, −13.73) | Strip 282° | (0.69, −12.87) | 4.11 | 4 |
| Spica | (25.16, −63.25) | Strip 282° | (15.91, −65.22) | 9.46 | 4 |
| Alkaid | (9.49, −18.48) | Strip 282° | (6.12, −19.19) | 3.44 | 4 |
| Arcturus | (22.39, −32.88) | Strip 282° | (9.61, −35.59) | 13.07 | 6 |
| Alphecca | (27.87, −20.25) | Strip 344° | (30.57, −10.85) | 9.79 | 4 |
| Rasalhague | (44.51, −4.61) | Strip 344° | (42.90, −10.22) | 5.83 | 4 |
| Vega | (26.36, 4.41) | Strip 21° | (25.17, 7.52) | 3.33 | 4 |
| Altair | (42.09, 22.44) | Strip 21° | (43.47, 18.83) | 3.86 | 4 |
| Deneb | (17.38, 14.90) | Strip 68° | (9.47, 18.10) | 8.53 | 4 |
| Markab | (9.88, 41.37) | Strip 68° | (13.90, 39.74) | 4.33 | 4 |

**Clearances, measured on this layout.** The smallest gap between two pointers is 4.6 mm, between Schedar and Deneb. The tightest place around a tip is Spica, 2.4 mm from the ecliptic ring. For Sirius the gap to the 187° strip is 4.1 mm, and for Deneb the gap to the 21° strip is 5.7 mm.

### Stars that are impractical as pointers

These three lie on the ecliptic ring or almost touch it. Build them as follows. They need no change to the data.

| Star | Problem | Build it as |
| --- | --- | --- |
| Regulus | 0.38 mm inside the graduated edge, so it is on the card itself | A filled dot of 0.7 mm radius on the star. A smaller one is lost in the edge line; the 0.32 mm that reaches past the edge is cut off. Read the plate at the edge beside it: the error is under 0.5° |
| Pollux | On the ring, 1.80 mm from its inner edge | A V-shaped notch cut into the inner edge, 4 mm wide, with its apex on the star. The ring is still 4.6 mm wide there |
| Hamal | Only 0.94 mm beyond the inner edge | A blunt tooth with its apex on the star |

**Replacements, approved by the owner on 2026-12-26.** They change the `rete` field in `stars.json`: Denebola and Mirach join the paper rete, and Hamal leaves it. Regulus stays only as a printed dot. The paper rete therefore has 24 pointers or notches and one dot, and the Hamal rows and checks in this file no longer apply.

| Replace | With | Tip | Attached to | Foot | Length | Base |
| --- | --- | --- | --- | --- | --- | --- |
| Regulus | Denebola (β Leo, 2.14) | (−1.78, −43.24) | Ecliptic, inner edge | (−3.82, −46.65) | 3.98 | 4 |
| Hamal | Mirach (β And, 2.07) | (−8.76, 27.19) | Ecliptic, inner edge | (−17.78, 34.63) | 11.70 | 6 |

- Keep the Regulus dot. It costs no cutting, and it shows that Regulus is almost on the Sun's path.
- Keep Pollux as a notch. Castor is 0.38 mm from the inner edge, Elnath is on the ring, and Alhena is hidden beside the 187° strip.
- With the replacements, at least 9 paper stars are above 15° at any sidereal time in Funchal, Porto and Melgaço.

### Names

Size 2.2, along the parent part, on its centre line. Turn each name so that it does not read upside down when the rete has 0h at the top.

| Parent | Distance of the middle of each name from the pin |
| --- | --- |
| Strip 21° | Vega 26.2, Altair 47.3 |
| Strip 68° | Schedar 13.0, Deneb 21.3, Alpheratz 30.8, Markab 42.1 |
| Strip 187° | Capella 21.5, Betelgeuse 48.6 |
| Strip 222° | Procyon 48.8, Alphard 64.0 |
| Strip 282° | Dubhe 12.7, Alkaid 20.0, Arcturus 36.8, Spica 67.1 |
| Strip 344° | Alphecca 31.5, Rasalhague 45.0 |
| Outer ring | Diphda, Rigel, Sirius: at radius 83, in the direction of the star |
| Hub | Mirfak: at radius 5.4, in the direction of the star |

On the ecliptic band, names are size 2.0 and centred 4.4 mm inside the outer edge:

- Aldebaran, Mirach and Denebola: in the direction of the foot, seen from the centre of the ecliptic.
- Pollux: beside its notch, 1 mm clear of it, on the Cancer side away from Leo.
- Regulus: starts 1 mm after the 150° line, inside Virgo, where the star is.
- The sign symbol moves along its own 30° to avoid names, as it avoids stars on the film.

### Drawing it

- Draw only the outline of the joined shape, as an `edge` cut line. No line may cross the inside of a joint. For each part, keep the pieces of its boundary that are outside every other part, and cut the Pollux notch last. Every boundary is a segment or an arc, so the results stay exact.
- This leaves 11 openings to cut out, from 324 mm² to 2,319 mm². Mark the waste with a small `×`: on an 8 mm grid, wherever the point is at least 2.5 mm from the card that stays. Every opening needs at least one.
- Explain the mark on the page: "Cut out the areas marked ×", translated. Cut the openings first and the outer circle last.

### Is it one piece?

1. Test points on a 0.25 mm grid, using the shapes and not the drawing. Mark a point as card if it is inside any part.
2. Flood-fill the card. Ignore groups under 0.5 mm², which are only the ends of the pointer tips on the grid. Exactly one group must remain. On this layout it is 6,476 mm².
3. Minimum width: keep only the frame points whose whole surroundings, to 1.6 mm, are also frame. They must still form one group. On this layout they do, with the pin hole counted as card.

| Minimum width | Value |
| --- | --- |
| Rings, strips, filler | 4 mm, except the filler ends, 3 mm |
| Ecliptic ring at the Pollux notch | 4.6 mm |
| Pointer, 2 mm before its tip | 0.7 mm (Rigel, the longest) |

The tips are the fragile part. If they bend in the paper test, use thicker card before making them wider.

## 5. Names

**Since 2026-12-27 the app is in European Portuguese only.** Use the pt-PT column of these tables. The Spanish and English columns stay as a record of the research.

A translated name is used only if one of these sources, opened on 2026-12-26, prints it. Everything else keeps the international name.

| Key | Source |
| --- | --- |
| A | IGN, Observatorio Astronómico Nacional, [*Atlas celeste 2026*, Canary Islands edition](https://astronomia.ign.es/rknowsys-theme/images/webAstro/paginas/publicaciones/atlas-celestes/Atlas_celeste_2026_Canarias.pdf). Searched as text |
| B | IGN, [winter 2019-2020](https://astronomia.ign.es/rknowsys-theme/images/webAstro/paginas/documentos/pdf/invierno2019-20.pdf), page 4 |
| C | Centro Ciência Viva do Algarve, bulletins [1109](http://www.ccvalg.pt/astronomia/newsletter/n_1109/n_1109.htm), [1278](http://www.ccvalg.pt/astronomia/newsletter/n_1278/n_1278.htm), [1765](http://www.ccvalg.pt/astronomia/newsletter/n_1765/n_1765.htm), [1907](http://www.ccvalg.pt/astronomia/newsletter/n_1907/n_1907.htm), [2117](http://www.ccvalg.pt/astronomia/newsletter/n_2117/n_2117.htm) |
| D | Portal do Astrónomo (NUCLIO), [winter sky](https://portaldoastronomo.org/2021/01/o-ceu-de-inverno/) and [summer sky](https://portaldoastronomo.org/2020/07/o-ceu-de-verao/) |
| E | University of Coimbra, [*Dois Astrolábios*](http://mat.uc.pt/~helios/Mestre/Guia/G01astro.htm) |
| F | [Priberam dictionary](https://dicionario.priberam.org/): see [validation-parts.md](validation-parts.md) |

### Stars

English uses the IAU name in `stars.json`. "Unverified" means that no opened source shows the name in that language, so the international form is kept.

| English | pt-PT | Source | es | Source |
| --- | --- | --- | --- | --- |
| Aldebaran | Aldebarã | C | Aldebarán | A, B |
| Algieba | Algieba | Unverified | Algieba | Unverified |
| Algol | Algol | D | Algol | A |
| Alhena | Alhena | Unverified | Alhena | A |
| Alioth | Alioth | Unverified | Alioth | A |
| Alkaid | Alkaid | C | Alcaid | A |
| Almach | Almach | D | Almach | Unverified |
| Alnilam | Alnilam | D | Alnilam | A |
| Alnitak | Alnitak | D | Alnitak | A |
| Alphard | Alphard | Unverified | Alfard | A |
| Alphecca | Alphecca | Unverified | Alfeca | A |
| Alpheratz | Alpheratz | Unverified | Alferatz | A |
| Altair | Altair | C, D | Altair | A, B |
| Arcturus | Arcturo | C | Arturo | A, B |
| Bellatrix | Bellatrix | D | Belátrix | A |
| Betelgeuse | Betelgeuse | C, D | Betelgeuse | A, B |
| Capella | Capela | C, 1109 | Capela | A, B |
| Castor | Castor | C, D | Cástor | A |
| Deneb | Deneb | C, D | Deneb | A |
| Diphda | Diphda | Unverified | Difda | A |
| Dubhe | Dubhe | Unverified | Dubhe | A |
| Elnath | Elnath | Unverified | Elnath | A |
| Hamal | Hamal | Unverified | Hamal | A |
| Kochab | Kochab | Unverified | Kocab | A |
| Markab | Markab | Unverified | Markab | A |
| Menkalinan | Menkalinan | C | Menkalinan | A |
| Mirach | Mirach | Unverified | Mirach | A |
| Mirfak | Mirfak | Unverified | Mirfak | A |
| Mirzam | Mirzam | D | Mirzam | A |
| Polaris | Polar | E | Polar | A, B |
| Pollux | Pólux | F | Pólux | A, B |
| Procyon | Procyon | C, D | Proción | A, B |
| Rasalhague | Rasalhague | D | Rasalhague | Unverified |
| Regulus | Régulo | C | Régulo | A |
| Rigel | Rigel | C, D | Rígel | A, B |
| Saiph | Saiph | D | Saiph | A |
| Schedar | Schedar | Unverified | Schedar | A |
| Sirius | Sírio | F | Sirio | A, B |
| Spica | Espiga | C | Espiga | A, B |
| Vega | Vega | C, D | Vega | A, B |
| Denebola | Denébola | C | Denébola | A |

- Portuguese usage is not uniform. Source C prints both *Capela* and *Capella*, and D keeps *Aldebaran*, *Arcturus* and *Regulus*. Priberam confirms *Sírio* and *Pólux*, so they are used. *Prócion* appeared only in search summaries, so it is not used.
- The full names are *Estrela Polar* (E) and *estrella Polar* (B). The label is "Polar" because space beside the pole is short.
- Key the translations by the Hipparcos number, not by the English name.

### Zodiac signs

| English | pt-PT | es |
| --- | --- | --- |
| Aries | Carneiro | Aries |
| Taurus | Touro | Tauro |
| Gemini | Gémeos | Géminis |
| Cancer | Caranguejo | Cáncer |
| Leo | Leão | Leo |
| Virgo | Virgem | Virgo |
| Libra | Balança | Libra |
| Scorpio | Escorpião | Escorpio |
| Sagittarius | Sagitário | Sagitario |
| Capricorn | Capricórnio | Capricornio |
| Aquarius | Aquário | Acuario |
| Pisces | Peixes | Piscis |

- Portuguese: [Simões and Fernandes, University of Coimbra](https://www.mat.uc.pt/~helios/Mestre/Novemb00/H62astlo.htm). Its accents are damaged in the copy online. *Gémeos* is the European spelling, from general knowledge.
- Spanish: the [CSIC virtual museum](https://museovirtual.csic.es/salas/universo/astro8.htm) prints Aries, Cáncer, Leo, Libra, Capricornio, Acuario and Piscis. Source A prints Virgo, Sagitario and Escorpio. *Tauro* and *Géminis* are unverified.
- These are signs, 30° each, not the constellations. Source A names the constellations differently: Carnero, Toro, Gemelos, Balanza.

### Months

| | |
| --- | --- |
| en | Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sept, Oct, Nov, Dec |
| pt-PT | jan, fev, mar, abr, mai, jun, jul, ago, set, out, nov, dez |
| es | ene, feb, mar, abr, may, jun, jul, ago, sept, oct, nov, dic |

Source: Unicode CLDR 48 (`en-GB`, `pt-PT`, `es-ES`), as shipped with Node. CLDR writes the Portuguese forms with a full stop: leave it out on the ring.

### Circles and parts

| English | pt-PT | es |
| --- | --- | --- |
| Tropic of Cancer | Trópico de Câncer | Trópico de Cáncer |
| Equator | Equador | Ecuador (A) |
| Tropic of Capricorn | Trópico de Capricórnio | Trópico de Capricornio (F) |
| Astronomical twilight | Crepúsculo astronómico | Crepúsculo astronómico |
| Rete | Aranha | Araña (F) |
| Rule | Régua | Regla |
| Alidade | Alidade (E) | Alidada (F) |
| Shadow square | Quadrado das sombras | Cuadrado de sombras |

- F is [A. Hernández Pérez, *El dragón en el astrolabio*, 2015](https://www.ucm.es/data/cont/docs/621-2015-06-03-Drag%C3%B3n_en_astrolabio.pdf), Universidad Complutense, page 20.
- English terms, except "Astronomical twilight", are in the [Oxford Museum of the History of Science, Epact](https://www.mhs.ox.ac.uk/epact/article.php?ArticleID=2), which says "twilight line".
- Terms without a key are unverified. *Aranha* and *cuadrado de sombras* appeared in search summaries of museum and university pages that did not open or were not read.
- "Trópico de Câncer" keeps *Câncer* although the sign is *Caranguejo*.

## 6. Acceptance checks

Calculate expected values in the test, without calling the function under test. Lengths are ±0.01 mm and angles ±0.01° unless stated.

### Back

| Check | Expected |
| --- | --- |
| Altitude ticks | 181, only with `y ≥ 0` (±0.001). 0° at `(±85, 0)`, 45° at `(±60.10, 60.10)`, 90° at `(0, 85)` |
| Zodiac ticks, inner end | 360. 0° at `(0, 74)`, 90° at `(−74, 0)`, 180° at `(0, −74)`, 270° at `(74, 0)` |
| Day ticks | 365, all in anticlockwise order. Steps from 0.95° to 1.03°, except 28 February to 1 March, 1.255° |
| Calendar table of section 1 | 24 dates, ±0.02° |
| Calendar against astronomy-engine, 2027 to 2034 | At 12:00 UT, every date under 0.45°. At 00:00 and 24:00 UT, under 1° |
| A date and its zodiac degree | Same direction: 1 January is at 280.99° on both |
| Shadow square | Ray at altitude 30° leaves the vertical side 23.09 below the axis. At 60°, the bottom side 23.09 from the axis |
| Front and back outlines | Equal after `x → −x` |

### Rule, alidade and throne

| Check | Expected |
| --- | --- |
| Fiducial edge | Every point has `y = 0` exactly. It passes through `(0, 0)` |
| Declination ticks | The table of section 2, on both arms |
| Rule against rete | For each of the paper stars, the distance of its declination on the rule equals the distance of its tip from the pin |
| Vane sight points | `y = −5` on both. Same height after folding: 8 mm |
| Vane strip | 9 × 44, folds at 8, 22 and 36 |
| Throne | Symmetrical in `x`. Top at `y = 125`. The straight sides are tangent to the top circle, ±0.1° |
| Page | Nothing printed within 5 mm of the paper edge. Ruler 100.00 mm |

### Paper rete

| Check | Expected |
| --- | --- |
| Tips | For the 23 pointers and the Pollux notch, the apex equals `starPoint(star)`, ±0.001 mm. The Regulus dot is centred on it |
| Film and paper | Same star, same place, ±0.001 mm |
| Graduated edge | Every tick starts on the ecliptic circle, ±0.001 mm |
| Attachment | Each foot lies on the edge of the parent in the table of section 4 |
| One piece | One group on a 0.25 mm grid, ignoring groups under 0.5 mm² |
| Frame width | Still one group after removing everything within 1.6 mm of its edge |
| Openings | 11, plus the pin hole. Each has at least one `×`, and no `×` touches the card that stays |
| Gaps | At least 4 mm between pointers, and 2 mm between a tip and any other part |
| Outline | No drawn line passes through the inside of the card, except the graduation, signs, names and pointer axes |

### Text

- Every star, sign, month and circle name exists. No text overlaps another text, a cut line or the page margin.
- The Sun warning is on the back page and beside every step that uses the Sun.
