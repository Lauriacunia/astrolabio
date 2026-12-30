# Method for the lessons on telling the time

Step 2 of [stage-2-plan.md](stage-2-plan.md), written on 2026-12-29. Text for the reader is in European Portuguese, inside block quotes marked **Text**. The final wording waits for the physical test.

**In short**

- Lesson 3 works on paper with these sights, by calculation. Nobody has tried it with a real instrument yet.
- **One exception.** On the card rete (option B), the card hides the plate at the Sun's place from 17 November to 25 January. Lesson 3 can't be done with it on those dates. See [section 1](#the-card-rete-in-winter).
- Followed exactly, at a good hour, the method is within 3.3 minutes by the Sun and 6.7 by a star.
- Don't measure within 2 hours of solar noon, or 2 and a half from November to January.

**How it was checked.** Altitudes and real times come from astronomy-engine, with refraction, for the centre of the Sun. The steps were followed with separate spherical trigonometry. The calendar and the time table were also recalculated from astronomy-engine. Then the same readings were taken from the project's own geometry:

| Project against the independent route | Largest difference |
| --- | --- |
| Calendar scale, 365 days | 0.003° |
| Time table, 308 municipalities, before rounding | 0.01 min. After rounding, 147 of 22,176 cells differ by 1 min, because they are almost on a half minute |
| Solar time read on the plate, six places | 0.02 min for the Sun, 0.01 min for five stars |

## 1. Lesson 3: the time by the Sun

### Text

> **As horas pelo Sol**
>
> **Nunca olhes para o Sol, nem através das miras nem ao longo da alidade. Olha só para a sombra e para a mancha de luz. Fica sempre com o Sol nas tuas costas ou de lado.**
>
> **Antes de começar.** Escolhe um sítio com sol e sem vento. Vê se a hora é boa: longe do meio-dia solar. Precisas do astrolábio, da tabela das horas (página 9) e de um lápis.
>
> **1. Pendura-o.** Segura o astrolábio pelo fio, com o verso virado para ti. Se puderes, prende o fio num gancho ou num ramo: assim ficas com as mãos livres.
>
> **2. Põe-no de perfil para o Sol.** Roda-o até a sombra dele no chão ser só um risco fino.
>
> **3. Põe a mira «Orifício» em cima.** Roda a alidade até a ponta dessa mira ficar em cima, do lado do Sol. A mira «Alvo» fica em baixo, do outro lado.
>
> **4. Segue a sombra.** Vira o verso só um bocadinho para o Sol. A mira «Orifício» faz uma sombra comprida, com uma mancha de luz lá dentro. Roda a alidade até essa sombra cair ao longo dela.
>
> **5. Leva a luz ao alvo.** Volta a pôr o astrolábio de perfil, devagar. A sombra estica até tapar a mira «Alvo», e a mancha de luz sobe pelo alvo. Acerta a alidade até a mancha encher o círculo pequeno.
>
> **6. Lê a altura.** Larga o astrolábio, espera que pare e confirma a mancha. Lê a escala de fora do verso na ponta de cima da alidade, na borda reta que passa pelo centro. Cada traço vale 1°. Anota a altura e a hora do teu relógio, para comparares no fim.
>
> **7. Mede outra vez, ao contrário.** Vira o astrolábio, para o Sol ficar do outro lado, e repete os passos 2 a 6 sem demora. Soma as duas alturas e divide por dois.
>
> **8. Descobre o lugar do Sol.** No verso, põe a borda da alidade na data de hoje. Na mesma ponta, lê o signo e o grau.
>
> **9. Põe o Sol na altura certa.** Na frente, procura esse signo e esse grau na borda graduada do círculo do zodíaco. Roda a aranha até esse ponto tocar a curva da altura que mediste. De manhã, usa o lado E, à esquerda. De tarde, usa o lado O, à direita. As curvas vão de 5 em 5 graus: entre duas, calcula a olho.
>
> **10. Lê a hora solar.** Sem mexeres na aranha, põe a borda da régua sobre o lugar do Sol. A ponta desse lado marca a hora solar no anel. Cada traço pequeno vale 5 minutos.
>
> **11. Passa para a hora do relógio.** Soma o valor da tabela para a data mais próxima. Já está!
>
> **É manhã ou tarde?** O que conta é o meio-dia solar, não as 12:00 do relógio. O meio-dia solar é às 12:00 mais o valor da tabela. No Porto, em julho, é por volta das 13:40. Se tiveres dúvidas, espera dez minutos e mede de novo: se o Sol subiu, usa o lado E.

The example in the PDF, followed step by step: Porto, 11 August 2027, 17:00. The Sun is at 39.72°, read as 39,5°. The date gives Leão 19°. On the west side, the rule shows 15:21. The table says 1:40. Result: 17:01.

### Is it workable?

| Question | Answer | Basis |
| --- | --- | --- |
| Size of the spot | 1.12 mm from the width of the Sun, plus the hole: 2.1 mm for a 1 mm hole. It fills the inner circle of the target, 2 mm across. With a 2 mm hole it is 3.1 mm and still fits in the 4 mm circle | Calculated |
| Brightness | About 80 % of direct sunlight at its centre, inside the shadow of the vane. Easy to see on white card with a clear Sun | Calculated. Visibility is an estimate |
| Finding it | The shadow leaves the target when the alidade is 4.3° off, so trial and error is slow. Step 4 solves it: with the back turned 10° to the Sun, the spot lies on the alidade 45 mm from the pinhole. It moves away as the disc turns edge-on and reaches the target at about 4° | Calculated |
| Fineness | 1° moves the spot 2.1 mm. Centring it to half a millimetre is 0.24° | Calculated |
| Scale | Ticks are 1.48 mm apart, so half a degree can be read | Calculated |
| Disc not quite edge-on | With the ray 4° out of the plane, an altitude of 65° reads 0.3° too high, and 45° reads 0.14° too high | Calculated |
| Safety | The lit face of the target is seen with the Sun behind or beside the reader. Never stand at the target end facing the Sun | Geometry |

- **Holding it is the hard part.** The disc twists on its thread, and touching the alidade tilts it. That is why the text suggests a hook, and says to let go before reading.
- **The upper end is the only one that can be read.** The lower half of the altitude scale is blank.
- **Measuring both ways** cancels the tilt of the disc and also any error in where the vanes were glued. One measurement is enough for a first try.
- NASA gives the same advice for pinhole projection: the Sun behind you, and never look through the hole ([source](https://science.nasa.gov/eclipses/safety/)).

### The card rete in winter

On option B, the ecliptic ring covers the plate inside the graduated edge. From ecliptic longitude 234.3° to 305.7°, the filler and the outer ring cover it outside too. Those are the Sun's places from **17 November to 25 January**. The reader can't see which altitude curve the point is on. This was found from the dimensions in [parts-spec.md](parts-spec.md) and confirmed in the cut lines of `retes.json`.

- The film rete (A) has no such problem.
- Lesson 4 still works all year, because the Sun's place is only used with the rule.
- On a few other dates, a strip crosses the edge: around 23 to 26 February, 10 to 15 May, 25 to 30 June, 30 July to 4 August and 4 to 8 October. The curve is visible 2 mm to either side, so it can be followed by eye.

**Proposed fix, for the owner to decide:** end the card at the ecliptic circle between directions −38° and 38°, with no filler and no outer ring there. On a 0.5 mm grid, using the frame without pointers, the rete is still one piece and at least 3.2 mm wide everywhere. A rete already built can be cut the same way, along the graduated edge. It has not been tried on paper, and the edge would be less protected.

Until then:

> **Tens a aranha de cartolina?** Entre 17 de novembro e 25 de janeiro, a cartolina tapa as curvas no lugar do Sol. Nessa altura, faz esta lição no ecrã e, lá fora, experimenta as horas por uma estrela.

## 2. Lesson 4: the time by a star

### Text

This agrees with page 9 of the PDF. It adds the rule for the date and how to choose a star.

> **As horas por uma estrela**
>
> **As miras com os entalhes são só para a noite. Nunca as uses para olhar para o Sol.**
>
> **1. Escolhe uma estrela.** Tem de estar na aranha, e não pode ser a Polar. Procura-a a meia altura no céu, a leste ou a oeste, longe da direção sul.
>
> **2. Pendura o astrolábio pelo fio,** com o verso virado para ti. Usa uma luz fraca, para os teus olhos se habituarem ao escuro.
>
> **3. Aponta.** Põe o olho junto à mira de baixo e roda a alidade até veres a estrela alinhada com os dois entalhes.
>
> **4. Lê a altura** no verso, na ponta de cima da borda da alidade, e anota-a. Se puderes, vira o astrolábio, mede de novo e faz a média.
>
> **5. Descobre o lugar do Sol.** No verso, põe a borda da alidade na data e lê o signo e o grau. **Depois da meia-noite, usa ainda a data em que a noite começou.**
>
> **6. Põe a estrela na altura certa.** Na frente, roda a aranha até a estrela ficar na curva dessa altura: do lado E se está a subir, do lado O se está a descer.
>
> **7. Lê a hora solar.** Sem mexeres na aranha, põe a borda da régua no **lugar do Sol**, não na estrela. A ponta desse lado marca a hora solar.
>
> **8. Soma o valor da tabela,** com a mesma data. Se passar das 24:00, tira 24 horas.
>
> **Está a subir ou a descer?** Vira-te para sul. As estrelas à tua esquerda, a leste, sobem. As da direita, a oeste, descem.

- **Stars that never set** follow the same rule: left half of the plate if they are east of north, right half if west. Each half has only one answer.
- **Stars high in the north**, such as Dubhe and Schedar, are slower: at best 8.4 and 7.3 minutes for each degree, against about 5 for Vega.
- Lining up the notches in the dark, 120 mm apart, was not tested.

### Which star, and when

Bright stars that pass the rule of section 3, in both Porto and Funchal unless stated. Mid-month, early in the night.

| When | East, rising | West, setting |
| --- | --- | --- |
| January, 20:00 | Aldebarã, Rigel, Betelgeuse, Pólux | Deneb |
| February, 21:00 | Procyon, Régulo | Aldebarã (Porto) |
| March, 21:00 | Régulo | Capela, Aldebarã, Rigel, Betelgeuse |
| April, 22:00 | Arcturo, Espiga | Sírio, Capela, Betelgeuse, Procyon |
| May, 22:30 | Arcturo | Pólux, Régulo, Capela |
| June, 23:00 | Vega, Altair | Régulo, Arcturo (Porto) |
| July, 23:00 | Altair, Deneb | Arcturo, Espiga |
| August, 22:30 | Altair | Arcturo |
| September, 21:30 | Alpheratz, Markab (fainter) | Arcturo |
| October, 21:00 | Alpheratz, Markab (fainter) | Vega (Porto) |
| November, 20:00 | Capela | Vega, Altair |
| December, 20:00 | Aldebarã, Capela | Vega, Altair, Deneb |

This is a choice, not a full list. The app can list every star that passes, for the municipality, date and hour.

> **Arcturo** (primavera e verão). Procura o Grande Carro. Segue a curva do cabo para fora, uns 30°: três punhos fechados, com o braço esticado. A primeira estrela muito brilhante é Arcturo.
>
> **Vega** (verão e outono). É a mais brilhante do Triângulo de Verão. As outras duas são Altair e Deneb.
>
> **Sírio** (inverno). É a estrela mais brilhante do céu. Procura as Três Marias, no meio de Orião, e segue essa linha para baixo e para a esquerda.
>
> **Cuidado com os planetas.** Não estão na aranha, porque mudam de lugar.

| Claim | Source and check |
| --- | --- |
| Arcturo from the handle | [Star Walk](https://starwalk.space/pt/news/ursa-major-constellation-guide), a commercial guide. From the star list, Alkaid to Arcturo is 30.7° |
| Triângulo de Verão, Vega the brightest | [Portal do Astrónomo, summer](https://portaldoastronomo.org/2020/07/o-ceu-de-verao/) |
| Sírio the brightest, Três Marias | [Portal do Astrónomo, winter](https://portaldoastronomo.org/2021/01/o-ceu-de-inverno/) |
| The belt points to Sírio | Calculated: the line passes 2.6° from it, 23° away |
| "Grande Carro", three fists for 30° | "Grande Carro" is in Star Walk. The fists are general knowledge |

**In 2027, Júpiter and Marte are within 14° of Régulo from February to June.** Júpiter reaches magnitude −2.6, brighter than Sírio. A beginner may take it for Régulo, so don't suggest Régulo in those months, although it is in the table.

## 3. When not to measure

### Error for 1° of altitude

```text
minutes for 1° = 4 / (cos φ · |sin A|)        A = azimuth, φ = latitude
```

The best possible value is 5.3 minutes in Porto and 4.8 in Funchal, with the Sun due east or west. It grows without limit at noon. "None" means that 1° more is higher than the Sun gets that day.

| Date | Altitude | Porto | Funchal |
| --- | --- | --- | --- |
| 21 December | 5° | 6.7 | 5.6 |
| | 10° | 7.3 | 5.9 |
| | 20° | 11.2 | 7.0 |
| | 25° | 38: −27 or none | 8.3 |
| | 30° | Not reached | 11.8 |
| 20 March | 10° | 5.4 | 4.8 |
| | 30° | 6.2 | 5.1 |
| | 40° | 7.8 | 5.6 |
| | 50° | Not reached | 7.3 |
| 21 June | 10° | 5.7 | 5.1 |
| | 40° | 5.3 | 4.8 |
| | 60° | 6.0 | 4.8 |
| | 70° | 10.3 | 5.1 |
| | 80° | Not reached | 11.7 |

Late September is like March, and early November like February.

### Rule for the reader

> **Quando medir?** O meio-dia solar é às 12:00 mais o valor da tabela. Não meças nas duas horas antes nem nas duas horas depois. De novembro a janeiro, deixa duas horas e meia. Perto do meio-dia, a altura do Sol quase não muda, e um erro pequeno na altura dá um erro grande na hora.
>
> Também não meças com o Sol quase no horizonte: a mancha de luz fica fraca, e há casas e árvores à frente.

The longest time needed to stay under 10 minutes per degree is 2 h 22 min, in Melgaço in late December. The shortest is 27 minutes, in Calheta (Madeira) in June. So the simple rule is enough almost everywhere, and stricter than needed in summer. The worst case at its limit is 10.6 minutes per degree, in Melgaço on 1 February.

### Rule for the app

For any municipality and date, with `λ` from the calendar scale and `sin δ = sin ε · sin λ`:

```text
cos H(a) = (sin a − sin φ · sin δ) / (cos φ · cos δ)
minutes(a) = 4 × max( H(a) − H(a+1°), H(a−1°) − H(a) )      H in degrees, from 0 to 180
```

| Class | Condition |
| --- | --- |
| Good | `a ≥ 5°` and `minutes(a) ≤ 10` |
| Fair | `a ≥ 5°` and `minutes(a) ≤ 15` |
| Poor | Anything else, or `a + 1°` is not reached that day |

The clock hours are `12:00 ± H/15 + table`. For a star, use its own declination and an altitude from 15° to 65°. A star higher than that is awkward to sight, and its curves are small. The 5°, 15° and 65° are estimates.

Good hours by the clock, from 5° of altitude:

| Date in 2027 | Porto | Funchal |
| --- | --- | --- |
| 15 January | 8:34–10:30, 14:58–16:54 | 8:41–11:28, 15:06–17:53 |
| 20 March | 7:09–11:07, 14:17–18:15 | 7:39–12:05, 14:25–18:51 |
| 21 June | 6:37–12:45, 14:27–20:35 | 7:31–13:42, 14:36–20:47 |
| 23 September | 7:54–11:52, 15:02–19:00 | 8:25–12:50, 15:12–19:37 |
| 21 December | 8:34–10:14, 14:52–16:32 | 8:38–11:12, 15:00–17:34 |

## 4. Tolerances

### The method itself (calculated)

Every step followed exactly, with unrounded readings. This holds the calendar scale, the five-day table, refraction and the fixed obliquity. When two columns of the table are equally near, both were tried.

**Sun.** Every day of 2027, 2028, 2030, 2032 and 2034, every 20 minutes, altitude 5° or more. Places: Porto, Bragança, Melgaço, Lisboa, Faro, Câmara de Lobos, Funchal, Ponta Delgada and Corvo.

| Minutes for 1° | Typical error (rms) | Largest |
| --- | --- | --- |
| Up to 10 | 0.6 to 1.1 min | 3.3 min (Câmara de Lobos, 31 March 2032) |
| 10 to 15 | 1.1 to 1.4 min | 4.3 min (Corvo, same date) |
| 15 to 20, 2027 only | 1.6 to 1.9 min | 4.3 min |
| Over 40, 2027 only | 5 to 7 min | 16 min, and sometimes no answer |

**Stars.** Every third night of 2027, 2028, 2030, 2031 and 2032, 22 stars of the card rete, altitude 15° to 65°, up to 10 minutes per degree. Places: Porto, Melgaço, Faro, Funchal, Ponta Delgada and Corvo. The two nights of the clock change are left out.

| When | Largest in 2027 | Largest in all five years |
| --- | --- | --- |
| Before midnight | 3.1 min | 5.6 min (29 December 2028) |
| After midnight, with the date of the evening | 4.0 min | 6.6 min (29 December 2028) |

- The star method depends more on the date: 1° on the zodiac is about 4 minutes, against 0 to 2 for the Sun.
- After midnight, the new date gives up to 5.1 minutes in 2027 instead of 4.0. The date of the evening is also the right one on the night the clocks change, until the change itself.

### Proposed tolerances for the app's tests

| Test | Tolerance |
| --- | --- |
| Solar time read on the plate, against spherical trigonometry | 0.1 min |
| Altitude read at a point of the plate | 0.01° |
| Lesson 3, whole method, unrounded, class Good | 4 min |
| Lesson 3, class Fair | 5 min |
| Lesson 4, unrounded, class Good | 6 min before midnight, 7 after |
| Lesson 3 with rounded readings (0.5°, 1°, 1 min), class Good | 7 min. The largest found in 2027 was 6.0; 114 of 28,460 were over 4 |
| Class Poor | No tolerance. Test that the app warns |

### The paper instrument (estimated)

Nothing here has been measured. These are guesses for a careful build, combined as independent errors.

| Source | Altitude |
| --- | --- |
| Centring the spot | 0.25° |
| Reading the scale | 0.25° |
| Pin holes off centre | 0.3° |
| Setting the point between two curves | 0.5° |
| Tilt of the disc, cancelled by measuring both ways | 0.5° |
| Vanes glued off line, cancelled the same way | 0.5° |

That gives about 0.7° when measuring both ways and 1° with a single measurement. With 5 to 10 minutes per degree, plus about 3 minutes for the date, the table and the rule:

- **Both ways:** usually within 10 minutes, seldom over 15.
- **One way:** usually within 10 to 15 minutes, seldom over 20.

Keep the «15 a 30 minutos nas primeiras vezes» of the PDF until the physical test replaces it.

## 5. Worked examples

Altitude is rounded to 0.5°, the zodiac to 1° and solar time to 1 minute. "True" values are from astronomy-engine.

### Sun

| Place | Date, side | True altitude → read | Zodiac | Solar time (true) | Table | Clock | Real | Difference |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Porto | 4 Feb, E | 16.60° → 16,5° | Aquário 16° | 8:40 (8:42) | 0:48 | 9:28 | 9:30 | −2 |
| Porto | 21 Jun, O | 38.58° → 38,5° | Caranguejo 0° | 15:54 (15:54) | 1:36 | 17:30 | 17:30 | 0 |
| Faro | 20 Apr, E | 36.49° → 36,5° | Touro 1° | 8:28 (8:29) | 1:30 | 9:58 | 10:00 | −2 |
| Faro | 15 Oct, O | 25.95° → 26° | Balança 22° | 15:12 (15:13) | 1:17 | 16:29 | 16:30 | −1 |
| Funchal | 20 Jul, E | 39.13° → 39° | Caranguejo 28° | 8:16 (8:16) | 2:14 | 10:30 | 10:30 | 0 |
| Funchal | 10 Dec, O (film rete) | 19.86° → 20° | Sagitário 19° | 14:58 (15:00) | 1:01 | 15:59 | 16:00 | −1 |
| Ponta Delgada | 22 Sep, E | 22.52° → 22,5° | Balança 0° | 7:56 (7:54) | 1:36 | 9:32 | 9:30 | +2 |
| Ponta Delgada | 29 Mar, O | 34.35° → 34,5° | Carneiro 9° | 15:12 (15:13) | 1:48 | 17:00 | 17:00 | 0 |

**The clocks change on 28 March 2027.** Same place, same clock time, one day apart. Both use column 26, `0:40 → 1:40`.

| Porto | True altitude → read | Zodiac | Solar time (true) | Table | Clock | Real | Difference |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 27 Mar, E | 41.65° → 41,5° | Carneiro 7° | 9:48 (9:50) | 0:40 | 10:28 | 10:30 | −2 |
| 28 Mar, E | 32.92° → 33° | Carneiro 8° | 8:50 (8:50) | 1:40 | 10:30 | 10:30 | 0 |

**A poor case.** Porto, 21 December, 12:15, 17 minutes before the Sun is highest. The true altitude is 25.32°, read as 25,5°. The highest the drawing allows that day is 25.4°, so the point **never touches the curve** and there is no answer. Read as 25°, it gives 11:28 + 0:33 = 12:01, which is 14 minutes early. The app must explain this, not show an error.

### Stars

| Place | Date, star, side | True altitude → read | Zodiac | Solar time (true) | Table | Clock | Real | Difference |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Porto | 15 Jan, Aldebarã, E | 58.47° → 58,5° | Capricórnio 25° | 19:18 (19:16) | 0:44 | 20:02 | 20:00 | +2 |
| Funchal | 12 Mar, Capela, O | 64.31° → 64,5° | Peixes 22° | 19:42 (19:43) | 1:18 | 21:00 | 21:00 | 0 |
| Faro | 14 May, Arcturo, E | 60.16° → 60° | Touro 24° | 21:01 (21:02) | 1:28 | 22:29 | 22:30 | −1 |
| Ponta Delgada | 12 Jun, Vega, E | 44.46° → 44,5° | Gémeos 22° | 21:17 (21:17) | 1:42 | 22:59 | 23:00 | −1 |
| Ponta Delgada | 15 Nov, Capela, E | 32.05° → 32° | Escorpião 23° | 20:34 (20:33) | 0:27 | 21:01 | 21:00 | +1 |

**Past midnight.** Porto, the night of 15 July, Arcturo in the west. True altitude 32.37°, read as 32,5°. Date of the evening: Caranguejo 23°. Solar time 22:50 (22:50). 22:50 + 1:41 = 24:31, so **0:31** on 16 July. Real time: 0:30.

**The night the clocks change.** Ponta Delgada, the night of 30 October, Capela in the east. True altitude 46.51°, read as 46,5°. With the date of the evening: Escorpião 7°, solar time 23:05 (23:04), 23:05 + 1:27 = 24:32, so **0:32**. Real time: 0:30. With the new date, 31 October, the table gives 0:27 and the result is 23:28, an hour wrong.

**A poor star.** Funchal, 12 March, 21:00, Sírio near the south. True altitude 40.19°, read as 40°. Solar time 19:48 (19:43), clock 21:06: 6 minutes late from only 0.2°. One degree lower gives 21 minutes more, and one degree higher has no answer.

## 6. Lesson 1: know your astrolabe

`φ` is the latitude and `ε = 23.436°`. Round to the nearest degree. Accept ±2° for questions 3 and 4 and ±1° for question 6: near the centre 1° is only 0.5 mm on the plate, and 0.7 mm at the tropic of Cancer.

| # | Question | Answer for Porto | Rule |
| --- | --- | --- | --- |
| 1 | «Encontra o horizonte, a linha mais grossa. De que lado nasce o Sol?» | Do lado E, à esquerda | Same everywhere |
| 2 | «Procura o zénite, o ponto por cima da tua cabeça. A que altura está?» | 90° | Same everywhere. The point is `R·tan((90° − φ)/2)` above the centre: 25.34 mm |
| 3 | «Que curva de altura passa pelo centro? É a altura da Estrela Polar, mais ou menos.» | 41° | `φ` |
| 4 | «A que altura chega o Sol ao meio-dia solar, no dia mais longo? E no mais curto?» | 72° e 25° | `90° − φ ± ε`: the two tropics on the vertical line, from the centre up. The smaller circle is the longest day. The shortest day is at the edge of the plate, beyond the letter S |
| 5 | «No anel das horas, que hora está em cima? Quanto vale cada traço pequeno?» | 12 (meio-dia); 5 minutos | Same everywhere |
| 6 | «No verso, procura o dia 1 de maio. Em que signo e grau está o Sol?» | Touro, 11° | Calendar scale: 41.29°. Same everywhere |

| Place | Question 3 | Question 4 |
| --- | --- | --- |
| Porto | 41° | 72° / 25° |
| Faro | 37° | 76° / 30° (29.5°) |
| Funchal | 33° | 81° / 34° |
| Ponta Delgada | 38° | 76° / 29° |

- **Question 3 is for the screen only,** with the rule and the pin hidden. On paper, the washer and the hub of the rule cover the centre. Polar is 0.6° from the pole, hence «mais ou menos».
- Follow each answer with the same thing on the paper instrument, except question 3.

## 7. Common mistakes

Base example for the Sun: Porto, 11 August 2027, altitude 39,5°, Leão 19°. Right answer: 15:21 solar, 17:01 clock.

| Mistake | Rule for the app | Reading |
| --- | --- | --- |
| Wrong side of the plate | `24 h − solar` | 8:39, clock 10:19 |
| Wrong end of the rule | `solar ± 12 h` | 3:21, clock 5:01 |
| Forgot the table | `clock = solar` | 15:21 as clock time |
| Added summer time again | `clock + 1 h` | 18:01 |
| Used the other value in the week of the change | `clock ± 1 h` | On 28 March, 9:30 instead of 10:30 |
| Wrong curve, 5° above or below | `solar(a ± 5°)` | 14:53 for 44,5° |
| Wrong curve, 10° above | `solar(a + 10°)` | 14:24 for 49,5° |
| Wrong month | `λ` of the same day, one month off | 15:44 (July) or 14:35 (September) |
| Read the day number as the zodiac degree (Leão 11°) | `λ` = sign + day | 15:29. Only 8 minutes: hard to notice |
| Read the opposite end of the alidade on the calendar | `λ + 180°` | Aquário 19°: the Sun reaches only 34° that day, so no answer |
| Read the lower edge of the rule, not the one through the centre | About ±29 min at the tip | About 15:50. With the other arm, about 14:52 |
| Read along the middle of the rule | About ±14 min | About 15:35 or 15:07 |

Base example for a star: Porto, 15 January 2027, Aldebarã, 58,5° E, Capricórnio 25°. Right answer: 19:18 solar, 20:02 clock.

| Mistake | Rule for the app | Reading |
| --- | --- | --- |
| Wrong side of the plate | Star with `+H` instead of `−H` | 22:21, clock 23:05 |
| Rule on the star, not on the Sun's place | `12 h + H/15` of the star | 10:29 |
| Wrong end of the rule or of the calendar | `solar ± 12 h` | 7:18 |
| Wrong star | Each rete star at that altitude | Capela: 18:37. Betelgeuse and Rigel never get that high |
| Day number as the zodiac degree | As above | 20:01 for Capricórnio 15°: 43 minutes late |
| New date after midnight, on a clock change | Other value of column 26 | An hour off |
| Sun's place on the curve, instead of the star | No answer if the Sun is lower | At most 28° that day |

**Recognising them.** Compare the answer with each mistake. Name one only if it is within 8 minutes of the answer, and more than 15 minutes from the right one. If two fit, ask instead of telling. The 8 and 15 are proposals.

> **Mensagens de ajuda**
>
> Quase! Puseste o Sol do lado O, mas ainda é manhã. Experimenta o lado E.
>
> Essa é a hora solar. Falta somar o valor da tabela.
>
> Leste a outra ponta da régua. Usa a que está em cima do lugar do Sol.
>
> Neste dia, o Sol não chega a essa altura. Vê outra vez a data e a altura.

## 8. What the virtual astrolabe shows and calculates

### Directions

The drawings turn **anticlockwise** for a positive `rotation`, in radians. SVG needs the opposite sign, as `svg.ts` already does. Angles below are in degrees, seen from the printed side of each part.

| Part | Movement | Drawing rotation (anticlockwise) |
| --- | --- | --- |
| Mother and plate | Fixed | 0 |
| Rete | Turns clockwise as time passes. Local sidereal time `θ` is the right ascension at the top | `−θ` |
| Rete, Sun's place `λ` at hour angle `H` | `H` is negative in the east, positive in the west | `−(α(λ) + H)` |
| Rete, star with right ascension `α` | Same | `−(α + H)` |
| Rule, `+x` end on solar time `T` | Clockwise as time passes | `90 − 15·(T − 12)` |
| Alidade, pinhole end on altitude `a`, right side | Up is anticlockwise | `a` |
| Same, left side | Up is clockwise | `180 − a` |
| Alidade, `+x` end on a date | Dates run anticlockwise | `90 + λ` |

- `solar time = 12 + H/15`, from 0 to 24.
- The alidade turns by itself: it doesn't move the front.
- Both ends of the rule and of the alidade are read. The app must know which one the reader means: the end over the Sun's place, or the pinhole end.

### Readings

| Reading | From | Show | Slider step |
| --- | --- | --- | --- |
| Altitude on the back | Alidade | 0,5° | 0,5° |
| Altitude of the Sun's place or star on the plate | `altitudeAt` of the turned point | 0,5°, or «abaixo do horizonte» | Rete: 0,25° |
| Date | Alidade on the calendar | Nearest day | 1 day |
| Sun's place | Calendar scale | Sign and whole degree, 0 to 29 | 1° |
| Side | Sign of `x` of the point | E or O | |
| Solar time | Rule | 1 min, `h:mm` | 1 min |
| Table value | The cell of the PDF, nearest date | As printed | |
| Clock time | Shown solar time + shown table value | 1 min, minus 24:00 when needed | |
| Quality of the hour | Section 3 | Boa, razoável, má | |

- Keep full precision inside, and round only what is shown. Add the two shown values, so that the sum on the screen is always right.
- Round a zodiac degree of 29.5 or more to 0 of the next sign.
- Use the table of the PDF, not an exact conversion, so that the screen and the paper give the same answer. If the exact time is shown too, call it «hora exata».
- «Agora» uses the time zone of the municipality, not that of the device.
- In lesson 3, show the spot of light on the target vane and the shadow. Never draw an eye there.
- Let lesson 3 choose the rete. For the card rete, warn between 17 November and 25 January.
- For lesson 1: the horizon, the zenith, one altitude curve, the two tropics and the ring of hours can each be lit up alone.

## 9. Corrections to existing documents

| Where | Problem | Proposal |
| --- | --- | --- |
| [parts-spec.md](parts-spec.md), section 4, "Ecliptic ring" | "The plate can be read right beside it" is false from 17 November to 25 January | Decide on the fix of section 1 |
| PDF page 9, step 2 | «Na data de hoje» is unclear after midnight | «Na data de hoje. Depois da meia-noite, usa ainda a data em que a noite começou.» |
| PDF page 9, clock change | «A partir desse dia vale o segundo» is an hour wrong between midnight and the change: 1:00 in winter time or 2:00 in summer time on the mainland and in Madeira, 0:00 or 1:00 in the Azores | The sentence above corrects the hours before the change. After it, the clock is an hour away from the result until the next evening. One line in the lesson is enough |
| [parts-spec.md](parts-spec.md), section 2, step 5 | Half the difference of the two altitudes is not only the tilt: it also holds the error of the vanes | Correct the sentence. The average is right |

The time table, the calendar scale, the checks and the first steps are otherwise consistent with these lessons.

## 10. Open questions

### For the owner

1. **Card rete:** change it as proposed in section 1, or keep it and warn the reader? Which rete are you testing now? With option B, the Sun test has to wait until 26 January, unless you cut it along the graduated edge.
2. Is it fine to teach measuring **both ways** from the start, or only as an improvement after the first success?
3. May the PDF get the sentence about the date after midnight?
4. On the screen, is one common answer (from the printed table) better than also showing the exact time?

### Only the physical test can answer

- Can the disc be kept edge-on by hand, or is a hook needed? How much wind is too much?
- Is the spot easy to see with a low or hazy Sun?
- How much do the two measurements differ? Half of it is the tilt plus the vanes.
- Does the alidade stay in place while it is read?
- How well can the point be set between two curves, on film and on card?
- Can the notches be lined up in the dark, and up to what altitude?
- How large is the real error? Write down the altitude, the solar time, the result and the clock time of each try, so that the source of the error can be found.

### Not verified

- *Aranha* and *régua* as names of parts in a museum or academic source, as already noted in [parts-spec.md](parts-spec.md).
- The method for Arcturo in a Portuguese academic source: only a commercial guide was opened.
