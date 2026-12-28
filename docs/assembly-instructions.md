# Cover, assembly instructions and time table

Content for step 5 of [plan.md](plan.md). Notes are in English. Text to print is in European Portuguese, inside block quotes or tables marked **Print**. A Spanish translation of it is in section 10, for the owner only.

Status: written on 2026-12-27, and reworded the same day with «tu», in the tone of [web-copy.md](web-copy.md), by the owner's decision. The instructions are the same: only the wording changed, except that step 6 now asks for an adult's help with the craft knife. The code prints the «tu» wording, including the texts of section 11, the front cover, the index and the page numbers. The owner has approved the time table and the wording for the split pin, but has not read the new tone yet. The paper test is still to do. Nothing here has been built on paper yet: the steps were checked against the drawings and by calculation.

## 1. Pages and variables

| Page | Content | Print on | In the print dialog |
| --- | --- | --- | --- |
| None | Front cover | Anything, or read it on screen | 1 |
| 1 | Print settings, index, retes, materials, notice, data credits | Plain paper | 2 |
| 2 | Front | Plain paper | 3 |
| 3 | Back | Plain paper | 4 |
| 4 | Film rete, option A | Film | 5 |
| 5 | Paper rete, option B | Card | 6 |
| 6 | Rule, alidade and vanes | Card | 7 |
| 7 and 8 | Assembly instructions | Plain paper | 8 and 9 |
| 9 | Time table, first steps, notice, data credits | Plain paper | 10 |

Pages 1 to 9 show their number at the bottom right. The code derives both columns of numbers from the page order.

Values in braces change with the municipality. The code calculates them, with `φ` the latitude and `ε = 23.436°`:

| Variable | Formula | Porto |
| --- | --- | --- |
| `{lugar}` | As in the page titles | Porto |
| `{latitude}` | As on the plate | 41,15° N |
| `{altura}` | `90° − φ + ε`, to the nearest degree | 72° |
| `{nascer}` | `12 h − H/15`, with `cos H = −tan φ · tan ε` and `H` in degrees | 4:31 |
| `{pôr}` | `12 h + H/15` | 19:29 |

Use «({lugar})» in brackets, as in the titles, so that no preposition has to agree with the name.

**Type.** 3.5 mm (10 pt) with a line height of 4.6 mm. Titles 4.4 mm. The notice and credits may go down to 2.6 mm. Use only characters that Archivo has: • → – ½ ′ × ° « » are safe.

## 2. Front cover and page 1

### Front cover

It has these words, the Astrolab mark and name, the author line and a drawing of the astrolabe in perspective, and nothing else.

**Print:**

> Astrolab
>
> **Astrolábio**
>
> {lugar}
>
> Latitude {latitude}
>
> Para imprimir, montar e explorar o céu.

### Page 1

**Print:**

> **Astrolábio ({lugar})**
>
> Vais construir um astrolábio planisférico: um mapa do céu que roda. Com ele, podes medir a altura dos astros e saber as horas pelo Sol ou pelas estrelas. Vamos a isso!

The next block needs a thick frame and the largest text after the title. It must come before the list of materials.

> **ANTES DE IMPRIMIR**
>
> • Papel: **A4**, só de um lado (sem frente e verso)
>
> • Escala: **100 %** (tamanho real)
>
> • Margens: **nenhumas**
>
> • **Nunca** escolhas «ajustar à página»
>
> **Faz um teste:** imprime só a página 2 (na impressora, escreve 3) em papel normal e mede a escala desenhada em baixo, de 0 a 100. Tem de medir **100 mm**. Se não medir, corrige as definições e repete. Depois, confirma a escala em todas as páginas com peças.

**Print, table. Heading «Índice»:**

| Página | O que encontras | Imprime em | Na impressora |
| --- | --- | --- | --- |
| 1 | Antes de imprimir, aranhas e materiais | Papel normal | 2 |
| 2 e 3 | Frente e verso | Papel normal | 3 e 4 |
| 4 **ou** 5 | Aranha: o mapa das estrelas | Película (4) ou cartolina (5) | 5 **ou** 6 |
| 6 | Régua, alidade e miras | Cartolina | 7 |
| 7 e 8 | Instruções de montagem | Papel normal | 8 e 9 |
| 9 | Tabela das horas e primeiros passos | Papel normal | 10 |

Below the table:

> A capa não tem número, mas a impressora conta-a. Para imprimires só algumas páginas, usa os números da última coluna.

**Print, table. Heading «Escolhe uma aranha: só precisas de uma»:**

| | A: película (página 4) | B: cartolina (página 5) |
| --- | --- | --- |
| Precisas de | Película própria para a tua impressora, ou uma loja de cópias | Cartolina e x-ato |
| Estrelas | Muitas, com as linhas das constelações | 25 estrelas brilhantes, quase todas na ponta de um bico |
| Trabalho | Recortar um círculo | Recortar 11 aberturas |
| Dificuldade | Fácil | Média, com ajuda de um adulto |

> **Materiais**
>
> • 6 folhas de papel normal (80 a 120 g/m²): 2 para as peças e 4 para os textos (mais 1, se quiseres a capa)
>
> • Cartolina de 200 a 300 g/m²: 1 folha, ou 2 com a aranha B. Vê o máximo que a tua impressora aceita
>
> • 1 folha de película transparente, só para a aranha A
>
> • Cartão rígido de 1,5 a 2 mm, com pelo menos 20 × 23 cm
>
> • 1 atache (prego de latão com duas pernas que se abrem), com pernas de 20 a 30 mm
>
> • 2 anilhas com 20 mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache
>
> • Cola em stick, fita-cola transparente e 50 cm de fio
>
> **Ferramentas:** tesoura, x-ato, régua de metal, base de corte, agulha grossa e dois alfinetes. Para testar: um peso pequeno, como uma porca.
>
> **Dificuldade:** média. Cortar o cartão com o x-ato é trabalho para um adulto.

The notice (section 11) and the data credits follow, then the author line.

**The name Astrolab.** The title of page 1 names the instrument, so it stays. Put the logo and «Astrolab» on the same line as the title, at the right margin. That takes no height: the widest title, Figueira de Castelo Rodrigo, is 129 mm of the 180 mm available. The name goes nowhere else on the numbered pages, because every other page is a part or an instruction, and each already has the author line. It can also go in the "creator" property of the file.

No assembly time is given, because nobody has measured one. Add it after the physical test.

"25 estrelas" is 23 pointers, the Pollux notch and the Regulus dot. The code should count them.

## 3. Assembly instructions (pages 7 and 8)

Two columns. Each figure goes beside its step.

**Print:**

> **1. Imprime e confirma os 100 mm**
>
> Imprime as peças a 100 %, sem margens. Mede a escala de cada página: 100 mm. (Fig. 1)
>
> **2. Cola o verso**
>
> Recorta o verso (página 3) com uma folga de 5 mm à volta da linha. Cola-o no cartão rígido, com o desenho para fora. Usa cola em stick, porque a cola líquida estica o papel. Deixa secar debaixo de um livro.
>
> **3. Alinha e cola a frente** (Fig. 2)
>
> Do lado do verso, espeta um alfinete, bem direito, na cruz do centro e outro na cruz do furo de suspensão. Têm de atravessar o cartão. Retira-os.
>
> Recorta a frente (página 2) também com folga e fura-a nos mesmos dois pontos. Passa cola nas costas da folha. Enfia os alfinetes na frente, com as cabeças do lado do desenho, e depois nos dois furos do cartão, do lado sem papel. O suporte, que é a parte com o furo, fica para cima nas duas faces. Encosta a folha ao cartão, retira os alfinetes e alisa-a. Deixa secar. Na figura, o verso está separado do cartão só para se ver a ordem.
>
> **4. Recorta o corpo**
>
> **Atenção: esta parte é para um adulto.** Corta sobre a base, com várias passagens leves e os dedos longe da lâmina. Segue o contorno grosso do lado do verso, incluindo o suporte. O arco fino por baixo do suporte não se corta.
>
> Cola fita-cola sobre o furo de suspensão, dos dois lados. Depois, alarga-o até 5 mm com a ponta do x-ato, sempre a partir do centro.
>
> **5. Faz a aranha: só uma**
>
> **A, película:** recorta pelo círculo exterior. O lado certo é aquele em que se leem os nomes. (Fig. 3)
>
> **B, cartolina:** com o x-ato e a ajuda de um adulto, recorta primeiro as 11 aberturas marcadas com ×, e só no fim o círculo exterior. Nos bicos, corta da ponta para a base. A ponta de cada bico é a estrela: não a arredondes. Pólux é o fundo de um entalhe, e Régulo é um ponto impresso. (Fig. 4)
>
> **6. Recorta a régua e a alidade**
>
> Recorta a régua. Recorta a alidade com folga e cola-a noutro pedaço de cartolina, com o desenho para fora. Só depois de colada é que a recortas pela linha. As leituras fazem-se na borda reta que passa pelo centro: corta-a com o x-ato e a régua de metal, com a ajuda de um adulto. Os retângulos finos da alidade não se cortam.
>
> **7. Faz as miras** (Fig. 5)
>
> Recorta as duas tiras, mas ainda não os losangos. Marca as dobras com uma ponta sem tinta. Dobra cada tira ao meio, com o desenho para fora. O losango fica um triângulo na dobra: corta-o com a tesoura, para fazer um entalhe.
>
> Abre a tira e põe cola só entre as duas dobras de fora, nas costas do desenho. Volta a fechá-la: a parte colada é a parede da mira. As pontas ficam sem cola. Dobra-as para fora, como dois pés.
>
> Na tira «Orifício», atravessa as duas camadas com a agulha, no círculo: o furo deve ter 1 mm. Não fures a tira «Alvo».
>
> Cola os pés nos retângulos da alidade, uma mira em cada ponta. A parede fica de pé, sobre a linha entre os dois retângulos. O nome da tira fica à vista.
>
> **8. Junta tudo** (Fig. 6)
>
> Com a agulha, fura o centro da régua, da aranha, do corpo e da alidade. Alarga os furos aos poucos, sempre à volta do centro, até as pernas do atache passarem justas.
>
> Com a frente virada para ti, enfia no atache, por esta ordem: anilha, régua, aranha, corpo, alidade, anilha. A régua e a aranha ficam com o desenho para ti. A alidade fica no verso, com as miras para fora.
>
> Abre as pernas ao longo da alidade, uma para cada lado, bem espalmadas. A régua, a aranha e a alidade têm de rodar com um dedo, mas não sozinhas. Só o corpo fica fixo. Se prender, afasta um pouco as pernas do cartão. Para usar a frente em cima da mesa, apoia o corpo em dois livros, para não esmagar as miras.
>
> **9. Põe o fio**
>
> Passa 25 cm de fio pelo furo de suspensão e dá um nó, para fazer uma argola com cerca de 10 cm. Segura sempre pelo fio, não pelo suporte.

**Print, in a frame. Heading «Está tudo certo?»:**

> **1. Fica direito?** Pendura-o. No mesmo furo, prende outro fio com um peso pequeno. Esse fio deve passar pelo centro e pelo traço comprido da borda de baixo. Se passar para lá do primeiro traço curto, esse lado pesa mais: cola um pedacinho de cartão do outro lado.
>
> **2. Roda bem?** Dá uma volta completa à aranha. A borda dela deve seguir sempre o círculo interior do anel das horas.
>
> **3. A régua está centrada?** Põe uma ponta da borda reta nas 12. A outra tem de marcar 0. Põe a borda sobre a estrela Arcturo: a escala da régua marca cerca de 19.
>
> **4. A alidade está centrada?** Com uma ponta da borda no 0 do verso, a outra também marca 0.
>
> **5. O teste do dia mais longo.** (Fig. 7) No verso, 21 de junho fica no início de Caranguejo. Na aranha, procura a linha entre Gémeos e Caranguejo e o ponto onde ela toca a borda graduada do círculo do zodíaco.
>
> • Roda a aranha até esse ponto ficar na linha vertical, entre o centro e o S. A altura lida nas curvas é cerca de **{altura}°**.
>
> • Roda-a até o ponto tocar a linha grossa do horizonte, do lado E. Põe a borda da régua sobre ele: a ponta desse lado marca cerca das **{nascer}**. Do lado O, marca cerca das **{pôr}**.
>
> São horas solares, não do relógio. Uma diferença até 1° ou 5 minutos é boa. Se for maior, vê se os furos estão no centro. Se tudo bate certo, parabéns: o teu astrolábio está pronto.
>
> **Sol: nunca olhes para o Sol através das miras nem ao longo da alidade. Usa só a sombra ou a luz projetada.**

The Sun warning also goes at step 7, in the same thick frame, because that is where the reader makes the sights:

> **Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.**

### Notes under the drawings of the parts

They must agree with the steps. The notes of the two retes (pages 4 and 5) are in section 11.

**Print, page 2, front:**

> Imprime em tamanho real (100 %) e sem margens, e confirma que a escala de 100 mm está certa. Recorta com 5 mm de folga e cola. O contorno exterior e o furo de suspensão só se cortam depois (passos 3 e 4, página 7).

**Print, page 3, back:**

> Imprime em tamanho real (100 %) e sem margens, e confirma que a escala de 100 mm está certa. Recorta com 5 mm de folga e cola no cartão rígido, antes da frente. O contorno só se corta no fim (passos 2 a 4, página 7).

**Print, page 6, rule, alidade and vanes:**

> Recorta pelas linhas grossas e dobra pelas tracejadas, pela ordem dos passos 6 e 7. Cola a alidade noutra cartolina antes de a recortares. Corta os dois losangos só depois de dobrares as tiras. Os retângulos finos da alidade são para colar, não para cortar. Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.

## 4. Why the steps are like this

| Topic | Reason |
| --- | --- |
| Back first | Altitudes are read on the back while it hangs, so its own hole and centre must be the master. A turn of the front does not affect any reading, because the front is not used hanging |
| Two pins | The board hides one sheet from the other, so matching thrones by eye does not work before cutting. The two points are 115 mm apart: 0.5 mm of error turns the sheet by 0.25° |
| Cutting after gluing | The three layers get the same edge. The outline is 190 × 220 mm |
| One pin for everything | It works. The front and back sheets are fixed to the board. The rule, rete and alidade turn on the pin |
| Leg length | The stack is about 4 to 6 mm: rule 0.3, rete 0.1 to 0.3, sheets and board 1.7 to 2.3, doubled alidade 0.6, two washers 1 to 2. Legs of 20 to 30 mm leave 14 to 26 mm to open |
| Legs along the alidade | They stay clear of the glue tabs, which start 52 mm from the centre, and of the shadow square, whose inner line is at 35 mm. The sight line is 8 mm above the alidade, so flat legs and a washer do not block the light |
| Only two washers | One under the head and one under the legs. A washer between the rete and the plate would lift the rete and add reading errors. A 20 mm washer hides no scale: the hubs have a radius of 10 mm, and the first tick of the rule is at 12.4 mm |
| Hole as wide as the legs | The legs are flat. In a round hole of the same width, they stay centred while the parts turn |
| Vane folds | Print outside at the middle fold, printed side up on the feet. The unprinted side of each foot takes the glue. This leaves the target visible on the inside of the alidade |
| Glue only between the outer folds | The two ends must open as feet. Glued together, they could not be fixed to the alidade |
| Diamond cut after folding | It is then a triangle on the fold, and one snip with scissors cuts both halves alike. The note of page 6 must not ask for it earlier |
| Washer hole | If the head of the pin goes through the washer, nothing holds the front parts |
| Pinhole after gluing | One push goes through both layers, so the two holes cannot be out of line |
| Two books under the body | The vanes stand 14 mm out from the back, so the finished astrolabe cannot lie flat |
| Pinhole end | The two ends of the alidade are alike, so either vane can go on either end |

Tolerances in the last test: 1° on the plate near the Tropic of Cancer is about 0.7 mm, and 5 minutes on the hour ring is 1.9 mm, one of the smallest divisions.

### Checked values

The altitude and the hours were calculated with spherical trigonometry, and again from the circles of the plate in the plane. The two agree to better than 0.01° and 0.1 s. For Porto, JPL Horizons puts the centre of the Sun on the horizon, without refraction, at 4:31.0 apparent solar time on 2027-06-21.

| Place | Latitude | `{altura}` | `{nascer}` | `{pôr}` |
| --- | --- | --- | --- | --- |
| Câmara de Lobos, the lowest | 32.65043° | 80.79° → 81° | 4:55 | 19:05 |
| Ponta Delgada | 37.73952° | 75.70° → 76° | 4:42 | 19:18 |
| Lisboa | 38.70804° | 74.73° → 75° | 4:39 | 19:21 |
| Porto | 41.14850° | 72.29° → 72° | 4:31 | 19:29 |
| Bragança | 41.80716° | 71.63° → 72° | 4:29 | 19:31 |
| Melgaço, the highest | 42.11337° | 71.32° → 71° | 4:28 | 19:32 |

The declination of Arcturus in `stars.json` is 19.03°, so 19 is right everywhere. On the back, 21 June is at 0.3° of Cancer.

These are geometric values. An almanac gives an earlier sunrise and a later sunset by a few minutes, because it includes refraction and the radius of the Sun.

## 5. Figures

Black lines on white, no shading, no perspective except where stated. Styles: `edge` for outlines, `fold` for folds, thin callout lines. Text in figures at least 2.6 mm. About 80 × 40 mm each.

| Fig. | Shows | Reuse | Labels |
| --- | --- | --- | --- |
| 1 | The printed ruler of a page with a real ruler against it, both ending at 100. Beside it, a smaller printed one, crossed out with a × | `ruler()` at reduced scale | «100 mm: certo», «Menos de 100 mm: errado» |
| 2 | The three layers apart, seen from an angle: front, board, back. Two pins go through the centre and the suspension hole of all three. Both thrones point up | `motherOutline()`, squeezed horizontally to suggest the angle | «frente», «cartão rígido», «verso», «alfinete» |
| 3 | Film rete with scissors on the outer circle | Outer circle and ecliptic of the film rete, without stars | «Corta aqui» |
| 4 | One opening of the paper rete, enlarged, with a pointer: arrows from tip to base. The pointer is card, so it has thin hatching. A small whole rete with the order: openings 1, outer circle 2 | Paper rete outline | «estrela = ponta», «sai» beside the ×, «fica» beside the base of the pointer, «1», «2» |
| 5 | Vane in four stages: flat strip; folded in half with the notch cut; feet folded out; glued on the alidade, seen from the side | `buildVane()` for the first. The rest are new lines: wall 14 mm, feet 8 mm | «desenho para fora», «pé», «furo de 1 mm», «cola» |
| 6 | Side view of the pin with all parts apart, in order | New: horizontal bars. Do not draw to scale | «anilha», «régua», «aranha», «corpo», «alidade», «anilha», «pernas abertas». Also «frente» just above the body and «verso» just below it |
| 7 | The test: the plate with the Cancer point of the rete at the top, and again on the horizon at E, with the rule across it | Front, ecliptic circle and rule, for the municipality | «S», «E», «{altura}°», «{nascer}» |
| 8 | Page 9: a star measured at night. The astrolabe hangs from the thread, seen from the back, and the eye looks along the two notches. The vanes are drawn larger and tilted, so that the notches show: on the real one they stand out from the page | `motherOutline()` and alidade | «fio», «entalhes», «altura» |

In figure 4, no callout may touch a corner of the opening before it reaches the tip: that corner would look like the star. The line from «estrela = ponta» crosses the long upper edge of the opening, far from its ends, and stops with a dot on the tip.

Figure 8 goes right after the numbered steps of «Primeiros passos», before «Faltam estrelas?». In it, draw a star and never the Sun, so that nobody copies the pose by day. If space is short, leave out figures 3 and 8.

## 6. Time table and first steps (page 9)

### What to print

**Heading:** «Da hora solar à hora do relógio ({lugar})»

> O astrolábio dá a hora solar. Para saberes a hora do relógio, soma o valor da tabela, em horas e minutos. Usa a data mais próxima. A hora de verão já está incluída.

**Print, table for Porto:**

| | 1 | 6 | 11 | 16 | 21 | 26 |
| --- | --- | --- | --- | --- | --- | --- |
| jan | 0:38 | 0:40 | 0:42 | 0:44 | 0:46 | 0:47 |
| fev | 0:48 | 0:48 | 0:49 | 0:48 | 0:48 | 0:47 |
| mar | 0:47 | 0:46 | 0:44 | 0:43 | 0:42 | 0:40 → 1:40 |
| abr | 1:38 | 1:37 | 1:35 | 1:34 | 1:33 | 1:32 |
| mai | 1:32 | 1:31 | 1:31 | 1:31 | 1:31 | 1:32 |
| jun | 1:32 | 1:33 | 1:34 | 1:35 | 1:36 | 1:37 |
| jul | 1:38 | 1:39 | 1:40 | 1:41 | 1:41 | 1:41 |
| ago | 1:41 | 1:40 | 1:40 | 1:39 | 1:38 | 1:36 |
| set | 1:34 | 1:33 | 1:31 | 1:29 | 1:27 | 1:26 |
| out | 1:24 | 1:23 | 1:21 | 1:20 | 1:19 | 1:18 → 0:18 |
| nov | 0:18 | 0:18 | 0:18 | 0:19 | 0:20 | 0:22 |
| dez | 0:24 | 0:26 | 0:28 | 0:30 | 0:33 | 0:35 |

> **De 24 a 31 de março e de 24 a 31 de outubro**, usa sempre a coluna 26. A hora muda no último domingo do mês: antes desse dia vale o primeiro valor, a partir desse dia vale o segundo.
>
> **Exemplo (Porto):** a 11 de agosto, o astrolábio marca 15:20. A tabela diz 1:40. 15:20 + 1:40 = **17:00** no relógio.
>
> A tabela acerta a menos de 3 minutos. A leitura no astrolábio é menos exata: conta com 15 a 30 minutos de diferença nas primeiras vezes.

The example can stay the same for every municipality, because it names Porto. Better: calculate it for the chosen one, with the same date and solar time.

The 15 to 30 minutes are the plan's guess. Replace them with the measured result.

> **Sol: nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.**

**Heading:** «Primeiros passos: as horas por uma estrela»

> **1.** De noite, segura o astrolábio pelo fio. Roda a alidade até veres uma estrela da aranha alinhada com os dois entalhes das miras. (Fig. 8) Lê a altura no verso, na ponta de cima da borda da alidade, e anota-a.
>
> **2.** Ainda no verso, põe a borda da alidade na data de hoje. Lê o signo e o grau: é o lugar do Sol.
>
> **3.** Na frente, roda a aranha até a estrela ficar na curva dessa altura: do lado E se está a subir, do lado O se está a descer.
>
> **4.** Sem mexer a aranha, põe a borda da régua no lugar do Sol, no círculo do zodíaco. Essa ponta da régua marca a hora solar no anel.
>
> **5.** Soma o valor da tabela. Se passar das 24:00, tira 24 horas. Já tens a hora do relógio.
>
> Em breve haverá um guia mais completo, com o Sol e outras experiências.

**Heading:** «Faltam estrelas?»

> Antares e Fomalhaut veem-se de Portugal, mas não estão na aranha. Ficam mais a sul do que o Trópico de Capricórnio, que é o limite deste astrolábio.

The notice, data credits and author line follow.

### How to calculate it

```text
correction = 60 × UTC offset − 4 × longitude − E        (minutes)
clock time = apparent solar time + correction
```

- The longitude is in degrees, positive towards the east. The offset is that of the date: 0 in winter and +1 in summer for the mainland and Madeira, −1 and 0 for the Azores.
- `E` is the equation of time, apparent minus mean. Use the mean of its values at 12:00 UT on that date in the eight years 2027 to 2034, the same convention as the calendar scale. The real years are within 0.22 minutes of that mean.
- Round once, at the end, to the nearest minute.
- April to September: summer time. November to February: winter time. In March and October, the columns 1 to 21 are always before the change, which falls between the 25th and the 31st. Only the two cells of the 26th need both values, in calendar order.
- Write `h:mm`. The correction is always positive: from 9 minutes in Miranda do Douro (November) to 2 h 15 in Calheta, Madeira (July). No sign is needed.
- Separate the months with summer time by a thicker line, above April and below September. The two double cells need more width than the others.

**Why one total.** The owner chose this layout on 2026-12-27. The alternative is a winter table plus "add one hour in summer". It is shorter to explain, but forgetting that hour is the easiest mistake to make. The weak side of this layout is that the table is wrong if Portugal stops changing the clocks.

**Expected accuracy.** The largest error of a user who follows the printed rule, on every day from 2027 to 2034, computed against astronomy-engine, is 1.72 minutes in Porto, 1.95 in Ponta Delgada and 1.91 in Funchal. Where two columns are as near, the worse one counts, since a reader may take it. All three are on 29 December 2028, halfway between two columns. Over all 308 municipalities the largest is 2.15 minutes, in Chaves on that same date, and 115 of them reach 2 minutes. That is why the page says less than 3.

**Clock changes.** The last Sundays of March and October, at 01:00 UTC everywhere in Portugal: [Planetário do Porto](https://planetario.up.pt/pt/recursos/Newsletter_mudancahora). [IPMA](https://www.ipma.pt/pt/educativa/hora/index.html?print=true) gives the same hours, without the Sundays.

### Expected values for tests

From [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), "local apparent solar time" at the coordinates of `municipalities.json`, at 12:00 UT, averaged over 2027 to 2034. Values are in minutes, **in winter time**, before rounding. Tolerance: 0.1 minutes. Add 60 in summer time.

| Date | Porto | Ponta Delgada | Funchal |
| --- | --- | --- | --- |
| 1 January | 37.96 | 46.19 | 71.15 |
| 11 February, near the maximum | 48.63 | 56.87 | 81.82 |
| 26 March | 40.05 | 48.29 | 73.25 |
| 16 April | 34.21 | 42.44 | 67.40 |
| 16 May | 30.84 | 39.07 | 64.03 |
| 21 June | 36.31 | 44.55 | 69.51 |
| 26 July | 41.01 | 49.24 | 74.20 |
| 11 August | 39.64 | 47.88 | 72.84 |
| 26 October | 18.39 | 26.62 | 51.58 |
| 1 November | 18.01 | 26.25 | 51.21 |
| 26 December | 35.06 | 43.29 | 68.25 |

Printed cells, with summer time included:

| Date | Porto | Ponta Delgada | Funchal |
| --- | --- | --- | --- |
| 1 January | 0:38 | 0:46 | 1:11 |
| 26 March | 0:40 → 1:40 | 0:48 → 1:48 | 1:13 → 2:13 |
| 21 June | 1:36 | 1:45 | 2:10 |
| 11 August | 1:40 | 1:48 | 2:13 |
| 26 October | 1:18 → 0:18 | 1:27 → 0:27 | 1:52 → 0:52 |
| 1 November | 0:18 | 0:26 | 0:51 |

## 7. Antares and Fomalhaut

At the epoch of the catalogue, 2030, their declinations are about −26.5° and −29.5°. The edge of the plate is at −23.4°. In Porto they reach about 22° and 19° above the southern horizon, so they are visible, but no astrolabe that ends at the Tropic of Capricorn can show them.

These two declinations start from J2000 values known from general use, moved to 2030 by hand. They are good to about 0.1°, which is enough for the sentence. They are not in `stars.json`.

## 8. Length

Measured on the laid out pages, for all 308 municipalities: A4, 15 mm side margins, 276 mm of height above the author line. All characters exist in Archivo. These are the figures with the «tu» texts and the sentence about an adult in step 6.

| Page | Least height left |
| --- | --- |
| 1 | 4.5 mm: tight, about one line of text |
| 7 | 16.7 mm, in the fuller column |
| 8 | 39.7 mm, in the fuller column |
| 9 | 5.7 mm: tight, about one line of text. A test keeps at least 4.6 mm |

If a page becomes too long, cut in this order: figure 8, figure 3, test 4, the sentence about a fuller guide after the first steps. Never cut the print settings or a Sun warning.

## 9. Terms and claims not verified

| Item | Finding |
| --- | --- |
| *Anilha*, *xis-ato*, *acetato* | Verified in Priberam: [anilha](https://dicionario.priberam.org/anilha), [xis-ato](https://dicionario.priberam.org/xis-ato), [acetato](https://dicionario.priberam.org/acetato). The dictionary writes *xis-ato*. *X-ato* is kept in the text as the familiar form, from general knowledge |
| *Atache* | Could not verify: not in Priberam under that spelling, and a web search found no shop that uses it. The text therefore describes the object |
| *Aranha* | Still not verified in a museum or academic source. Priberam has no astrolabe sense. Search summaries show it on general pages. The Museu de Angra page and the Portuguese World History Encyclopedia page refused to open |
| *Régua* as a part | Not verified. The University of Coimbra page uses the word only to describe the alidade |
| *Suporte* for the throne | A plain word chosen for beginners, not a term from a source |
| *Película*, *cola em stick*, *base de corte* | General knowledge |
| Glue, tape, card weights and washers | Practical advice, not tested |
| Difficulty | An estimate |

## 10. Spanish translation, not printed

Traducción para la revisión de la propietaria. Sigue el orden de los textos impresos.

### Portada

Astrolab. **Astrolabio.** {lugar}. Latitud {latitud}. Para imprimir, montar y explorar el cielo.

### Página 1

**Astrolabio ({lugar}).**

Vas a construir un astrolabio planisférico: un mapa del cielo que gira. Con él puedes medir la altura de los astros y saber la hora por el Sol o por las estrellas. ¡Vamos allá!

**ANTES DE IMPRIMIR**

- Papel: **A4**, por una sola cara (sin doble cara)
- Escala: **100 %** (tamaño real)
- Márgenes: **ninguno**
- **Nunca** elijas «ajustar a la página»

**Haz una prueba:** imprime solo la página 2 (en la impresora, escribe 3) en papel normal y mide la escala dibujada abajo, de 0 a 100. Tiene que medir **100 mm**. Si no, corrige los ajustes y repite. Después, comprueba la escala en todas las páginas con piezas.

**Índice**

| Página | Qué encuentras | Imprime en | En la impresora |
| --- | --- | --- | --- |
| 1 | Antes de imprimir, arañas y materiales | Papel normal | 2 |
| 2 y 3 | Cara delantera y dorso | Papel normal | 3 y 4 |
| 4 **o** 5 | Araña: el mapa de las estrellas | Película (4) o cartulina (5) | 5 **o** 6 |
| 6 | Regla, alidada y miras | Cartulina | 7 |
| 7 y 8 | Instrucciones de montaje | Papel normal | 8 y 9 |
| 9 | Tabla de las horas y primeros pasos | Papel normal | 10 |

La portada no tiene número, pero la impresora la cuenta. Para imprimir solo algunas páginas, usa los números de la última columna.

**Elige una araña: solo necesitas una**

| | A: película (página 4) | B: cartulina (página 5) |
| --- | --- | --- |
| Necesitas | Película adecuada para tu impresora, o una copistería | Cartulina y cúter |
| Estrellas | Muchas, con las líneas de las constelaciones | 25 estrellas brillantes, casi todas en la punta de un pico |
| Trabajo | Recortar un círculo | Recortar 11 aberturas |
| Dificultad | Fácil | Media, con ayuda de un adulto |

**Materiales**

- 6 hojas de papel normal (80 a 120 g/m²): 2 para las piezas y 4 para los textos (más 1, si quieres la portada)
- Cartulina de 200 a 300 g/m²: 1 hoja, o 2 con la araña B. Mira el máximo que acepta tu impresora
- 1 hoja de película transparente, solo para la araña A
- Cartón rígido de 1,5 a 2 mm, de al menos 20 × 23 cm
- 1 encuadernador (clavo de latón con dos patas que se abren), con patas de 20 a 30 mm
- 2 arandelas de 20 mm de diámetro como máximo, con un agujero más pequeño que la cabeza del encuadernador
- Pegamento en barra, cinta adhesiva transparente y 50 cm de hilo

**Herramientas:** tijeras, cúter, regla de metal, base de corte, aguja gruesa y dos alfileres. Para probar: un peso pequeño, como una tuerca.

**Dificultad:** media. Cortar el cartón con el cúter es trabajo para un adulto.

### Montaje

**1. Imprime y comprueba los 100 mm.** Imprime las piezas al 100 %, sin márgenes. Mide la escala de cada página: 100 mm. (Fig. 1)

**2. Pega el dorso.** Recorta el dorso (página 3) dejando 5 mm alrededor de la línea. Pégalo en el cartón rígido, con el dibujo hacia fuera. Usa pegamento en barra, porque el líquido estira el papel. Déjalo secar debajo de un libro.

**3. Alinea y pega la cara delantera** (Fig. 2)**.** Por el lado del dorso, clava un alfiler, bien recto, en la cruz del centro y otro en la cruz del agujero de suspensión. Tienen que atravesar el cartón. Retíralos.

Recorta la cara delantera (página 2) también con margen y perfórala en los mismos dos puntos. Pon pegamento en el reverso de la hoja. Pasa los alfileres por ella, con las cabezas del lado del dibujo, y después por los dos agujeros del cartón, por el lado sin papel. El soporte, que es la parte con el agujero, queda hacia arriba en las dos caras. Apoya la hoja en el cartón, retira los alfileres y alísala. Déjala secar. En la figura, el dorso está separado del cartón solo para que se vea el orden.

**4. Recorta el cuerpo. Atención: esta parte es para un adulto.** Corta sobre la base, con varias pasadas ligeras y los dedos lejos de la cuchilla. Sigue el contorno grueso del lado del dorso, incluido el soporte. El arco fino de debajo del soporte no se corta.

Pega cinta adhesiva sobre el agujero de suspensión, por los dos lados. Después, agrándalo hasta 5 mm con la punta del cúter, siempre desde el centro.

**5. Haz la araña: solo una**

- **A, película:** recorta por el círculo exterior. El lado correcto es aquel en el que se leen los nombres. (Fig. 3)
- **B, cartulina:** con el cúter y la ayuda de un adulto, recorta primero las 11 aberturas marcadas con ×, y solo al final el círculo exterior. En los picos, corta de la punta a la base. La punta de cada pico es la estrella: no la redondees. Pólux es el fondo de una muesca, y Régulo es un punto impreso. (Fig. 4)

**6. Recorta la regla y la alidada.** Recorta la regla. Recorta la alidada con margen y pégala en otro trozo de cartulina, con el dibujo hacia fuera. Recórtala por la línea solo después de pegarla. Las lecturas se hacen en el borde recto que pasa por el centro: córtalo con el cúter y la regla de metal, con la ayuda de una persona adulta. Los rectángulos finos de la alidada no se cortan.

**7. Haz las miras** (Fig. 5)**.** Recorta las dos tiras, pero todavía no los rombos. Marca los pliegues con una punta sin tinta. Dobla cada tira por la mitad, con el dibujo hacia fuera. El rombo queda como un triángulo en el pliegue: córtalo con las tijeras, para hacer una muesca.

Abre la tira y pon pegamento solo entre los dos pliegues exteriores, en el reverso del dibujo. Vuelve a cerrarla: la parte pegada es la pared de la mira. Los extremos quedan sin pegamento. Dóblalos hacia fuera, como dos pies.

En la tira «Orifício», atraviesa las dos capas con la aguja, en el círculo: el agujero debe tener 1 mm. No perfores la tira «Alvo» (blanco).

Pega los pies en los rectángulos de la alidada, una mira en cada punta. La pared queda de pie, sobre la línea entre los dos rectángulos. El nombre de la tira queda a la vista.

**Nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada.**

**8. Júntalo todo** (Fig. 6)**.** Con la aguja, perfora el centro de la regla, de la araña, del cuerpo y de la alidada. Agranda los agujeros poco a poco, siempre alrededor del centro, hasta que las patas del encuadernador pasen justas.

Con la cara delantera hacia ti, pasa por el encuadernador, en este orden: arandela, regla, araña, cuerpo, alidada, arandela. La regla y la araña quedan con el dibujo hacia ti. La alidada queda en el dorso, con las miras hacia fuera.

Abre las patas a lo largo de la alidada, una a cada lado, bien aplastadas. La regla, la araña y la alidada tienen que girar con un dedo, pero no solas. Solo el cuerpo queda fijo. Si se atasca, separa un poco las patas del cartón. Para usar la cara delantera sobre la mesa, apoya el cuerpo en dos libros, para no aplastar las miras.

**9. Pon el hilo.** Pasa 25 cm de hilo por el agujero de suspensión y haz un nudo, para formar un lazo de unos 10 cm. Sujétalo siempre por el hilo, no por el soporte.

### ¿Está todo bien?

1. **¿Queda recto?** Cuélgalo. En el mismo agujero, sujeta otro hilo con un peso pequeño. Ese hilo debe pasar por el centro y por la raya larga del borde de abajo. Si pasa más allá de la primera raya corta, ese lado pesa más: pega un trocito de cartón en el otro lado.
2. **¿Gira bien?** Da una vuelta completa a la araña. Su borde debe seguir siempre el círculo interior del anillo de las horas.
3. **¿La regla está centrada?** Pon una punta del borde recto en las 12. La otra tiene que marcar 0. Pon el borde sobre la estrella Arturo («Arcturo»): la escala de la regla marca cerca de 19.
4. **¿La alidada está centrada?** Con una punta del borde en el 0 del dorso, la otra también marca 0.
5. **La prueba del día más largo.** (Fig. 7) En el dorso, el 21 de junio queda al principio de Cáncer. En la araña, busca la línea entre Géminis y Cáncer y el punto donde toca el borde graduado del círculo del zodiaco.
   - Gira la araña hasta que ese punto quede en la línea vertical, entre el centro y la S. La altura leída en las curvas es de unos **{altura}°**.
   - Gírala hasta que el punto toque la línea gruesa del horizonte, del lado E. Pon el borde de la regla sobre él: la punta de ese lado marca cerca de las **{nascer}**. Del lado O, marca cerca de las **{pôr}**.

Son horas solares, no del reloj. Una diferencia de hasta 1° o 5 minutos es buena. Si es mayor, mira si los agujeros están en el centro. Si todo cuadra, enhorabuena: tu astrolabio está listo.

**Sol: nunca mires al Sol a través de las miras ni a lo largo de la alidada. Usa solo la sombra o la luz proyectada.**

### Notas debajo de los dibujos

- **Página 2, cara delantera:** Imprime a tamaño real (100 %) y sin márgenes, y comprueba que la escala de 100 mm está bien. Recorta dejando 5 mm de margen y pega. El contorno exterior y el agujero de suspensión solo se cortan después (pasos 3 y 4, página 7).
- **Página 3, dorso:** Imprime a tamaño real (100 %) y sin márgenes, y comprueba que la escala de 100 mm está bien. Recorta dejando 5 mm de margen y pega en el cartón rígido, antes que la cara delantera. El contorno solo se corta al final (pasos 2 a 4, página 7).
- **Página 6, regla, alidada y miras:** Recorta por las líneas gruesas y dobla por las discontinuas, en el orden de los pasos 6 y 7. Pega la alidada en otra cartulina antes de recortarla. Corta los dos rombos solo después de doblar las tiras. Los rectángulos finos de la alidada son para pegar, no para cortar. Nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada.

### Textos de las figuras

Fig. 1: «100 mm: correcto», «Menos de 100 mm: incorrecto». Fig. 2: «cara delantera», «cartón rígido», «dorso», «alfiler». Fig. 3: «Corta aquí». Fig. 4: «estrella = punta», «sale» (se quita), «queda» (se conserva). Fig. 5: «dibujo hacia fuera», «pie», «agujero de 1 mm», «pegamento». Fig. 6: «arandela», «regla», «araña», «cuerpo», «alidada», «arandela», «patas abiertas», «cara delantera», «dorso». Fig. 8: «hilo», «muescas», «altura».

### Tabla de las horas y primeros pasos

**De la hora solar a la hora del reloj ({lugar}).** El astrolabio da la hora solar. Para saber la hora del reloj, suma el valor de la tabla, en horas y minutos. Usa la fecha más próxima. La hora de verano ya está incluida.

**Del 24 al 31 de marzo y del 24 al 31 de octubre**, usa siempre la columna 26. La hora cambia el último domingo del mes: antes de ese día vale el primer valor, a partir de ese día vale el segundo.

**Ejemplo (Oporto):** el 11 de agosto, el astrolabio marca las 15:20. La tabla dice 1:40. 15:20 + 1:40 = **17:00** en el reloj.

La tabla acierta con menos de 3 minutos de error. La lectura en el astrolabio es menos exacta: cuenta con 15 a 30 minutos de diferencia las primeras veces.

**Sol: nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada.**

**Primeros pasos: la hora por una estrella**

1. De noche, sujeta el astrolabio por el hilo. Gira la alidada hasta ver una estrella de la araña alineada con las dos muescas de las miras. (Fig. 8) Lee la altura en el dorso, en la punta de arriba del borde de la alidada, y anótala.
2. Todavía en el dorso, pon el borde de la alidada en la fecha de hoy. Lee el signo y el grado: es el lugar del Sol.
3. En la cara delantera, gira la araña hasta que la estrella quede en la curva de esa altura: del lado E si está subiendo, del lado O si está bajando.
4. Sin mover la araña, pon el borde de la regla en el lugar del Sol, en el círculo del zodiaco. Esa punta de la regla marca la hora solar en el anillo.
5. Suma el valor de la tabla. Si pasa de las 24:00, resta 24 horas. Ya tienes la hora del reloj.
6. Pronto habrá una guía más completa, con el Sol y otros experimentos.

**¿Faltan estrellas?** Antares y Fomalhaut se ven desde Portugal, pero no están en la araña. Quedan más al sur que el Trópico de Capricornio, que es el límite de este astrolabio.

## 11. Texts in `page-text.ts`

The new wording of the notes, warnings, notice and file details. The Sun warning and the notice are the same on the web and in the PDF.

| Where | Earlier text | Text | Spanish |
| --- | --- | --- | --- |
| Sun warning: under the parts, on the back, at step 7 | Nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada. | Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada. | Nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada. |
| Notice, on the web and on pages 1 and 9 | Projeto educativo e sem fins lucrativos. Este site foi construído com recurso a inteligência artificial (IA), pelo que pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não use este astrolábio para navegação nem para decisões de segurança. Nunca olhe diretamente para o Sol, nem através das miras. | Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras. | Proyecto educativo y sin ánimo de lucro. Este sitio se ha construido con la ayuda de inteligencia artificial (IA), así que puede contener errores. Los cálculos se han verificado, pero la precisión depende de la impresión y del montaje. No uses este astrolabio para navegar ni para tomar decisiones de seguridad. Nunca mires directamente al Sol, ni a través de las miras. |
| Note, page 2, front | Imprima em tamanho real (100 %) e sem margens, e confirme que a escala de 100 mm está certa. Recorte com 5 mm de folga e cole. O contorno exterior e o furo de suspensão só se cortam depois (passos 3 e 4, página 7). | Imprime em tamanho real (100 %) e sem margens, e confirma que a escala de 100 mm está certa. Recorta com 5 mm de folga e cola. O contorno exterior e o furo de suspensão só se cortam depois (passos 3 e 4, página 7). | Imprime a tamaño real (100 %) y sin márgenes, y comprueba que la escala de 100 mm está bien. Recorta dejando 5 mm de margen y pega. El contorno exterior y el agujero de suspensión solo se cortan después (pasos 3 y 4, página 7). |
| Note, page 3, back | Imprima em tamanho real (100 %) e sem margens, e confirme que a escala de 100 mm está certa. Recorte com 5 mm de folga e cole no cartão rígido, antes da frente. O contorno só se corta no fim (passos 2 a 4, página 7). | Imprime em tamanho real (100 %) e sem margens, e confirma que a escala de 100 mm está certa. Recorta com 5 mm de folga e cola no cartão rígido, antes da frente. O contorno só se corta no fim (passos 2 a 4, página 7). | Imprime a tamaño real (100 %) y sin márgenes, y comprueba que la escala de 100 mm está bien. Recorta dejando 5 mm de margen y pega en el cartón rígido, antes que la cara delantera. El contorno solo se corta al final (pasos 2 a 4, página 7). |
| Note, page 4, film rete | Imprima em tamanho real (100 %) e sem margens, em película transparente própria para a sua impressora. Recorte pelo círculo exterior. | Imprime em tamanho real (100 %) e sem margens, em película transparente própria para a tua impressora. Recorta pelo círculo exterior. | Imprime a tamaño real (100 %) y sin márgenes, en película transparente adecuada para tu impresora. Recorta por el círculo exterior. |
| Note, page 5, paper rete | Imprima em tamanho real (100 %) e sem margens, em cartolina. Recorte primeiro as aberturas marcadas com × e, no fim, o círculo exterior. | Imprime em tamanho real (100 %) e sem margens, em cartolina. Recorta primeiro as aberturas marcadas com × e, no fim, o círculo exterior. | Imprime a tamaño real (100 %) y sin márgenes, en cartulina. Recorta primero las aberturas marcadas con × y, al final, el círculo exterior. |
| Note, page 6. The Sun warning follows it | Recorte pelas linhas grossas e dobre pelas tracejadas, pela ordem dos passos 6 e 7. Cole a alidade noutra cartolina antes de a recortar. Corte os dois losangos só depois de dobrar as tiras. Os retângulos finos da alidade são para colar, não para cortar. | Recorta pelas linhas grossas e dobra pelas tracejadas, pela ordem dos passos 6 e 7. Cola a alidade noutra cartolina antes de a recortares. Corta os dois losangos só depois de dobrares as tiras. Os retângulos finos da alidade são para colar, não para cortar. | Recorta por las líneas gruesas y dobla por las discontinuas, en el orden de los pasos 6 y 7. Pega la alidada en otra cartulina antes de recortarla. Corta los dos rombos solo después de doblar las tiras. Los rectángulos finos de la alidada son para pegar, no para cortar. |
| Page titles | Astrolábio ({lugar}): frente, verso, aranha em película, aranha de cartolina, régua, alidade e pínulas (miras) | No change | Astrolabio ({lugar}): cara delantera, dorso, araña de película, araña de cartulina, regla, alidada y pínulas (miras) |
| File details, title | Astrolábio ({lugar}) | No change | Astrolabio ({lugar}) |
| File details, subject | Astrolábio para imprimir e montar, concelho: {lugar} | No change | Astrolabio para imprimir y montar, municipio: {lugar} |
| Names on the vanes | Orifício / Alvo | No change | Orificio / Blanco |
| Author line, author's name and data credits | As in the plan | No change, word for word | — |

In `instructions-text.ts`, `SHADOW_WARNING` becomes «Sol: nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.», as in section 6. The page title «Astrolábio ({lugar}): instruções de montagem» does not change.

**Length.** Compared with the earlier wording over all 308 municipalities: pages 1 and 9 keep exactly the same free height. The free heights of pages 7 and 8 are in section 8. The notes under the parts, the notice and the warning on the back take the same number of lines.
