# Stage 2 plan: learn to use it

Status: approved by the owner on 2026-12-29, with the mockup of the page. The method and the worked examples are in [lessons-method.md](lessons-method.md). The page is being built.

Stage 1 gives people an astrolabe. Stage 2 teaches them to use it: first on the screen, where a mistake costs nothing, then outdoors with the paper one.

## Goal

Someone who has built the astrolabe, and knows no astronomy, can tell the time by the Sun and by a star without help. Each lesson ends with something done with the paper instrument.

The site already promises a guide to using the Sun, and the PDF promises a fuller guide, with the Sun and other experiments. Those come first.

## What we build

### 1. A virtual astrolabe

The astrolabe of the chosen municipality, flat and large, with parts that move.

- **Front:** the rete and the rule turn. **Back:** the alidade turns. A button changes side.
- Each part moves by dragging and also with a slider, so it works with a keyboard and without dragging.
- It says what is being read: the altitude, the Sun's place in the zodiac, the solar time and the clock time. Lessons can hide the answer until the reader has tried.
- «Agora» sets it to the present sky over the municipality.
- It is the reader's own paper astrolabe on the screen: same drawings, same curves, same names.

### 2. Six short lessons

Each has the same shape: what you will find out, the steps on the virtual astrolabe, a practice question with an answer, and «Agora lá fora», to do with the paper one.

| # | Lesson | What the reader does | Needs |
| --- | --- | --- | --- |
| 1 | Conhece o teu astrolábio | Finds the horizon, the zenith, the altitude curves and the ring of hours | Nothing |
| 2 | Mede uma altura | Measures a rooftop or a street lamp with the alidade | Daylight or night |
| 3 | As horas pelo Sol | Measures the Sun by its spot of light, sets the rete and reads the time | Sun |
| 4 | As horas por uma estrela | The same with a star, by night | A clear night |
| 5 | Quando nasce e se põe o Sol | Finds sunrise, sunset and the length of any day | Nothing |
| 6 | O céu desta noite | Sets a date and an hour, and sees which stars are up and where | Nothing, then a clear night |

### 3. Challenges and a short history

- **Challenges:** the height of a building with the shadow square, the longest and shortest day of your municipality, and comparing readings with a friend in another one.
- **History:** one short page on where the instrument comes from and how it differs from the mariner's astrolabe. Every claim has a source.

## Out of scope

Accounts, saved progress on a server, points and rankings, phone sensors, geolocation, augmented reality, video, other countries and other languages.

## Safety

Never look at the Sun through the sights. Use the shadow or the projected spot of light.

- The warning stands before the first step of every lesson and challenge that involves the Sun, not only in the footer.
- No drawing shows an eye behind the alidade when the target is the Sun.
- Lesson 2 never uses the Sun as a target.

## How it is built

- A new page, `/aprender`, loaded only when it is opened, so the first page does not get heavier. It keeps `?place=`. The site has a single address today, so opening or reloading `/aprender` directly needs a change in `vercel.json`.
- The moving parts are the SVG drawings of stage 1, one on top of another, each turned by the browser. No new drawing code, and no 3D: a reading needs a flat view.
- What each position means goes in `src/app/astrolabe/`, as pure functions: angle of a part to altitude, solar time or zodiac place, and back. Most of it exists already in `projection.ts`, `sun.ts` and `clock-time.ts`.
- Same style as the rest: technical plan, violet lines, «tu», movement only when it explains something.
- No new dependency is expected.

## Work breakdown

Each step can be shown to the owner, and nothing is published without permission.

| # | Step | Lead | Done when |
| --- | --- | --- | --- |
| 1 | Physical test of the paper astrolabe | Owner | Doubts, time taken and size of the errors are written down |
| 2 | Method and worked examples for lessons 3 and 4: steps, tolerance and when not to measure | `astrolabe-expert` | Examples for Porto, Faro, Funchal and Ponta Delgada give the stated answer |
| 3 | Mockup of the page and the virtual astrolabe | Main session | The owner likes it |
| 4 | Virtual astrolabe | `developer`, `tester` | The accuracy criteria pass, and it works by keyboard and on a phone |
| 5 | Lessons 1 and 3, reviewed. **First release** | `astrolabe-expert`, `developer`, `reviewer` | Someone tells the time by the Sun with only the lesson |
| 6 | Lessons 2 and 4. **Second release** | Same | Someone tells the time by a star with only the lesson |
| 7 | Lessons 5 and 6, challenges and history. **Third release** | Same | All sources are read and cited |

Steps 2 to 4 don't depend on step 1. The texts of the lessons do: they must answer the doubts that really came up.

## Acceptance criteria

- **Same instrument:** a position on the screen reads the same as on the paper drawing, by the same geometry.
- **Right answers:** for four seasons and at least six places, including the Azores and Madeira, following each lesson exactly gives the time of astronomy-engine within the tolerance set in step 2, before any code is written.
- **Edges:** days when the clocks change, times after midnight, a star that never sets, and the Sun near noon.
- **Access:** WCAG 2.2 AA. Every movement has an alternative to dragging, and every reading is also text.
- **Light:** the first page does not grow, and turning a part is smooth on an ordinary phone.
- **People:** at least one person who did not build the project completes lesson 3 alone.

## Risks

| Risk | Response |
| --- | --- |
| Someone looks at the Sun | Warning before the first step, method by shadow only, and no drawing that suggests otherwise |
| Near noon the Sun's height hardly changes, so the time comes out badly | The lesson says when to measure, with hours for the municipality |
| Solar time and clock time get mixed up | Both are always shown with their names, and the table of the PDF is used in every example |
| Too much text | One idea to a step, and try it before reading more |
| A drawing full of lines is hard to use on a phone | Zoom on the area of the step, and light up only the curve that matters |
| The paper gives larger errors than expected | Use the measured error in the lessons, not the estimate |

## Built so far

First half of step 4 and 5, on 2026-12-29:

- `/aprender`, loaded only when it is opened, with the title, the municipality selector, the note and the Sun warning. The header of both pages has «[ Aprende ]». `vercel.json` rewrites `/aprender` to the page.
- The virtual astrolabe: front and back, parts turned by dragging and by slider, the readings in four boxes, «Agora», the curve of the Sun's altitude, the Sun's place and the light on the back.
- The readings are pure functions in `src/app/astrolabe/readings.ts`, tested against the worked examples of the method and against astronomy-engine.
- Two notices, in the PDF and on the web: the card rete and the Sun in winter, and the date to use after midnight.

Not built: the path of the six lessons, the lessons with their steps and practice questions, «Agora lá fora», hiding a reading until the reader has tried (the astrolabe can do it, nothing asks for it yet), the choice of rete on screen, and lighting up single curves for lesson 1.

Lessons 1 and 3, also on 2026-12-29:

- The path of the six lessons. 1 and 3 open, the rest say «em breve». The open lesson is `?lesson=` in the address, beside `?place=`; lesson 1 is the default.
- Lesson 1 (six steps, on the plate alone except the last) and lesson 3 (five steps, one measurement, the double one afterwards), each step with a practice question whose numbers are calculated for the municipality.
- «Agora lá fora», with the Sun warning in lesson 3 and the common mistakes. The «Experimenta» filler is gone, as the lessons say what it said.
- The plate lines of the virtual astrolabe are at 3:1 or more on the page. The PDF and the first page are unchanged.

Still not built: lessons 2, 4, 5 and 6, the choice of rete on screen, and the drawing of the astrolabe in «Agora lá fora».

On 2026-12-30, the expert's corrections were applied to both lessons: texts, the hours not to measure on the nights the clocks change, 2° of tolerance in questions 3 and 4 of lesson 1, the zodiac lit with the calendar, and the light drawn where the sights stand. The first page and page 9 of the PDF now send the reader to «Aprende» instead of saying that a guide is coming.

Batch 1 of the design review of «Aprende», 2026-12-30: the question, the step buttons and the readings sit in one panel beside the drawing (under it on a phone); the lesson title starts its section; what comes before a lesson is said in step 1 only, with «Quando medir?» folded; − and + beside each slider; «Ampliar» magnifies the drawing on the tip or scale being read; lesson 3 ends with a button to «Agora lá fora»; the back no longer shows the ring with a dot, which means the Sun's place on the front. Lessons 2 and 4 and the stars for tonight come next; the paused files are in `tmp/pausa/`.

Batch 2, the same day: the six parts of lesson 3 are folded and can be opened from «Agora lá fora»; the step is `?step=` in the address, from 1, replacing the history entry; links lead from the introduction to the download, from «Agora lá fora» to the first page and, after a download, to lesson 1; on a phone the drawings of the parts are two to a row, the drawings of the steps are smaller and each reading is one line. The share image (`og:image`) is `public/share.png`, in Portuguese.

For lesson 4 (stars): say that after midnight the date is the one on which the night began, in the alidade and in the table, also on the night the clocks change. It is left out of lesson 3 on purpose.

For the expert: the practice example is always 11 August 2027 at 15:20 solar, so the hours to avoid that are shown for today can differ from the hour of the example. The sentences to check are marked «mine» in section 12 of `web-copy.md`.

## Decisions of the owner, 2026-12-29

1. **Where it lives:** a page of its own, `/aprender`, linked from the first one and from the PDF.
2. **What comes first:** the virtual astrolabe with lessons 1 and 3, because the guide to the Sun is already promised.
3. **Who it is for:** curious people from about 12 years old, alone or with an adult, with no astronomy needed.
4. **How to get there:** a link in the header, «[ Aprende ]», in place of the label with the municipality and latitude («[ Exemplo: Porto · 41,15° N ]») and in the same style. It keeps `?place=`. It goes online together with the page, never before.
5. **Without a municipality:** the page opens with Porto as an example, as the first page does.
   - The browser's own selector stands at the top, with the note «Estás a ver o exemplo do Porto. Escolhe o teu concelho para aprenderes com o teu céu.» Choosing one changes the astrolabe and the examples at once, without leaving the lesson.
   - Lesson 1 and the practice questions work with the example.
   - «Agora» and «Agora lá fora» need the real place. Without one they show the yellow warning, «Falta o concelho. Escolhe um na lista para usares o teu céu.», and nothing else is blocked.
   - The choice is kept in both directions between the two pages.

## The card rete and the Sun

On the card rete, the card hides the altitude curve at the Sun's place from 17 November to 25 January, so lesson 3 can't be done with it on those dates ([lessons-method.md](lessons-method.md#the-card-rete-in-winter)). The film rete has no such problem, and lesson 4 works all year with both. Lesson 3 says so to the reader. A different cut is to be decided after the physical test: near the December solstice the ecliptic touches the edge of the plate, so removing card outside it may not be enough.
