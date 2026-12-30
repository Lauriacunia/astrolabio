# Web copy

All the visible text of the web page, for the project's new name and tone. Notes are in English, page text is in European Portuguese, and the Spanish translation is for the owner only.

Status: proposal of 2026-12-27, waiting for the owner. A native speaker has not read it yet: see [For a native speaker](#for-a-native-speaker).

## Rules

- **Name:** the project is **Astrolab**. The instrument is still «astrolábio», in lower case.
- **Voice:** «tu», short sentences, friendly but plain. One exclamation mark on the whole page, in the ready message, and one in the PDF, on page 1.
- **Same part names as the PDF:** régua, aranha, frente, verso, alidade, miras, atache, película, cartolina.
- **«Escala», not «régua», for the 100 mm check.** The page now says «confirme que a régua mede 100 mm», but «régua» is also a part of the astrolabe. The PDF already says «a escala desenhada em baixo, de 0 a 100».
- **Same words as the PDF,** which also changes to «tu»: see [assembly-instructions.md](assembly-instructions.md). Materials, retes, steps, warnings and notice can still come from the shared texts. The page needs its own version only where section 7 says so.
- **Values in braces** come from the code. In the texts below, `**` marks bold.
- Keep a non-breaking space between a number and its unit, and in «100 %».

## 1. Page title, description and Open Graph

In `src/index.html`.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| `<title>` | Astrolabio: um astrolábio para imprimir para o seu concelho | Astrolab: constrói o teu astrolábio grátis | Astrolab: construye tu astrolabio gratis |
| `description` | Escolha o seu concelho de Portugal e descarregue um PDF com um astrolábio planisférico para imprimir e montar. | Escolhe o teu concelho, em Portugal, e descarrega grátis um PDF com um astrolábio para imprimir e montar. Inclui as instruções. | Elige tu municipio, en Portugal, y descarga gratis un PDF con un astrolabio para imprimir y montar. Incluye las instrucciones. |
| `og:site_name` | Astrolabio | Astrolab | Astrolab |
| `og:title` | Um astrolábio para o seu concelho | Constrói um astrolábio para o teu concelho | Construye un astrolabio para tu municipio |
| `og:description` | Same as `description` | Que horas são? Pergunta às estrelas. Escolhe o teu concelho, descarrega o PDF grátis e monta o teu astrolábio. | ¿Qué hora es? Pregúntaselo a las estrellas. Elige tu municipio, descarga el PDF gratis y monta tu astrolabio. |

## 2. Header and hero

In `app.html` and `hero-visual.html`.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Brand | Astrolabio | Astrolab | Astrolab |
| Logo, if the name is not written beside it | None | Text alternative: Astrolab | Astrolab |
| Title, over three lines | Construa o seu astrolábio para Portugal | Constrói / o teu / astrolábio | Construye / tu / astrolabio |
| Description | None | **Que horas são? Pergunta às estrelas.** Um astrolábio é um mapa do céu que roda e te dá as horas, de dia e de noite. Imprime o teu. | **¿Qué hora es? Pregúntaselo a las estrellas.** Un astrolabio es un mapa del cielo que gira y te da la hora, de día y de noche. Imprime el tuyo. |
| Label joined to the astrolabe by a line | None | Portugal | Portugal |
| Caption: example, latitude and plate radius | Exemplo: Porto / Latitude 41,15° N / Raio da placa 85 mm | Remove from the hero. Section 5 has all three | — |
| Text alternative of the drawing and the 3D view, example | Astrolábio montado (Porto): a placa, com a aranha e a régua por cima. | Astrolábio montado (exemplo: {concelho}): a placa, com a aranha e a régua por cima. | Astrolabio montado (ejemplo: {municipio}): la placa, con la araña y la regla encima. |
| Text alternative, municipality chosen | The same | Astrolábio montado ({concelho}): a placa, com a aranha e a régua por cima. | Astrolabio montado ({municipio}): la placa, con la araña y la regla encima. |
| The drawing fails | Não foi possível mostrar o desenho. Pode descarregar o PDF na mesma. | Não deu para mostrar o desenho. Podes descarregar o PDF na mesma. | No se pudo mostrar el dibujo. Puedes descargar el PDF igualmente. |

If the logo sits beside the written name, give it an empty text alternative, so that a screen reader does not say the name twice. The line to «Portugal» is decoration and needs none.

The description has 28 words. **Alternatives:**

| | Text | Spanish | Words |
| --- | --- | --- | --- |
| A | Um mapa do céu que roda nas tuas mãos e te diz as horas pelo Sol ou pelas estrelas. Sem pilhas nem Internet. Imprime o teu. | Un mapa del cielo que gira en tus manos y te dice la hora por el Sol o por las estrellas. Sin pilas ni Internet. Imprime el tuyo. | 26 |
| B | Um astrolábio de papel, feito para o teu concelho. Com ele, medes a altura das estrelas e sabes as horas sem olhar para o telemóvel. Só falta imprimir. | Un astrolabio de papel, hecho para tu municipio. Con él mides la altura de las estrellas y sabes la hora sin mirar el móvil. Solo falta imprimirlo. | 28 |

## 3. Create block

The heading, introduction and controls, in `app.html`, `download-panel.html` and `download-panel.ts`.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Title | None | Cria o teu astrolábio grátis | Crea tu astrolabio gratis |
| Introduction | Escolha o seu concelho e descarregue um PDF com as peças para imprimir e montar. O PDF inclui as instruções de montagem. | Escolhe o teu concelho e descarrega o PDF, com as peças e as instruções de montagem. Não precisas de te registar. | Elige tu municipio y descarga el PDF, con las piezas y las instrucciones de montaje. No hace falta que te registres. |
| Selector label | Concelho | O teu concelho | Tu municipio |
| Selector placeholder | Escolha um concelho | Escolhe um concelho | Elige un municipio |
| Selector, loading | A carregar os concelhos… | A carregar os concelhos… | Cargando los municipios… |
| Selector option | {concelho} ({distrito ou ilha}) | No change | {municipio} ({distrito o isla}) |
| Button | Descarregar PDF | Descarregar o PDF | Descargar el PDF |
| Button, busy | A gerar… | A criar o PDF… | Creando el PDF… |
| Status, busy | A gerar o PDF… | O teu PDF está a ser criado. Espera um bocadinho. | Tu PDF se está creando. Espera un poquito. |
| Status, ready | PDF pronto: {ficheiro} | Já está! O teu PDF chama-se {ficheiro}. Antes de o imprimires, vê as definições aqui em baixo. | ¡Ya está! Tu PDF se llama {archivo}. Antes de imprimirlo, mira los ajustes aquí abajo. |
| Status, button pressed before the list has loaded | Os concelhos ainda estão a carregar. Aguarde um momento. | Os concelhos ainda estão a carregar. Espera só um momento. | Los municipios todavía se están cargando. Espera solo un momento. |
| Yellow warning | Por favor, selecione um concelho para gerar o seu astrolábio. | Falta o concelho. Escolhe um na lista para criares o teu astrolábio. | Falta el municipio. Elige uno de la lista para crear tu astrolabio. |
| Error, the list | Não foi possível carregar a lista de concelhos. Se continuar a falhar, recarregue a página. | Não deu para carregar a lista de concelhos. Tenta outra vez. Se continuar a falhar, recarrega a página. | No se pudo cargar la lista de municipios. Inténtalo otra vez. Si sigue fallando, recarga la página. |
| Error, the PDF | Não foi possível gerar o PDF ({concelho}). Verifique a ligação à Internet e tente outra vez. Se continuar a falhar, recarregue a página. | Não deu para criar o PDF ({concelho}). Vê se tens ligação à Internet e tenta outra vez. Se continuar a falhar, recarrega a página. | No se pudo crear el PDF ({municipio}). Comprueba si tienes conexión a Internet e inténtalo otra vez. Si sigue fallando, recarga la página. |
| Retry button, both errors | Tentar outra vez | Tentar outra vez | Intentarlo otra vez |

The ready message says «aqui em baixo», so the print settings must stay below the button. If the layout changes, end it at «vê as definições de impressão».

**Alternatives for the title:**

| | Text | Spanish |
| --- | --- | --- |
| A | Cria grátis o teu astrolábio | Crea gratis tu astrolabio |
| B | Faz um astrolábio para o teu concelho, grátis | Haz un astrolabio para tu municipio, gratis |

## 4. Print settings

In `print-settings.ts`. Shown twice: in the create block and in «Como fazer».

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Heading | Antes de imprimir | Antes de imprimir | Antes de imprimir |
| 1 | Papel **A4**. | Papel: **A4**, só de um lado (sem frente e verso). | Papel: **A4**, por una sola cara (sin doble cara). |
| 2 | Escala **100 %** («tamanho real»). Nunca «ajustar à página». | Escala: **100 %** («tamanho real»). **Nunca** «ajustar à página». | Escala: **100 %** («tamaño real»). **Nunca** «ajustar a la página». |
| 3 | Margens: **nenhuma** (sem margens). | Margens: **nenhumas**. | Márgenes: **ninguno**. |
| 4 | Imprima primeiro uma página em papel comum e confirme que a régua mede **100 mm**, antes de usar cartolina ou película. | **Faz um teste:** imprime só a página 2 (na impressora, escreve 3) em papel normal e mede a escala desenhada em baixo, de 0 a 100. Tem de medir **100 mm**. Se não medir, corrige as definições e repete. Só depois usa cartolina ou película. | **Haz una prueba:** imprime solo la página 2 (en la impresora, escribe 3) en papel normal y mide la escala dibujada abajo, de 0 a 100. Tiene que medir **100 mm**. Si no mide eso, corrige los ajustes y repite. Solo después usa cartulina o película. |

The short version under the download button reads: «Antes de usar cartolina ou película, testa a página 2 (na impressora, escreve 3): a escala tem de medir **100 mm**». The print dialog counts the cover of the PDF, which has no page number.

«Só de um lado» is new on the page. The PDF already asks for it, because each part is glued by its blank side.

## 5. «O teu astrolábio»

In `your-astrolabe.html`, with the callouts and facts of `preview/drawings.ts`.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Heading | O seu astrolábio | O teu astrolábio | Tu astrolabio |
| Lead, example | A placa é calculada para a latitude da sede do concelho. Estes são os seus números. | Por agora, isto é só um exemplo. Escolhe o teu concelho e o desenho muda, porque a placa depende da latitude. | Por ahora, esto es solo un ejemplo. Elige tu municipio y el dibujo cambia, porque la placa depende de la latitud. |
| Lead, municipality chosen | The same | A placa, com as curvas do céu, foi calculada para a latitude da sede do teu concelho. Aqui tens os números do teu astrolábio. | La placa, con las curvas del cielo, está calculada para la latitud de la capital de tu municipio. Aquí tienes los números de tu astrolabio. |
| Label, example | Exemplo: {concelho} · {distrito ou ilha} | No change | Ejemplo: {municipio} · {distrito o isla} |
| Label, municipality chosen | {concelho} · {distrito ou ilha} | No change | {municipio} · {distrito o isla} |
| The drawing fails | Não foi possível mostrar o desenho. Pode descarregar o PDF na mesma. | Não deu para mostrar o desenho. Podes descarregar o PDF na mesma. | No se pudo mostrar el dibujo. Puedes descargar el PDF igualmente. |
| Text alternative of the drawing | Frente do astrolábio ({concelho}): o anel das horas, o horizonte e as curvas do céu. | No change | Cara delantera del astrolabio ({municipio}): el anillo de las horas, el horizonte y las curvas del cielo. |
| Name of the callout list, for screen readers | Partes da frente | No change | Partes de la cara delantera |

The two leads need a small change in the template, which already knows whether it shows the example.

**Callouts and facts.** No change: they are names and data, and they match the PDF.

| Where | Text | Spanish |
| --- | --- | --- |
| Callout | Furo de suspensão | Agujero de suspensión |
| Callout | Anel das horas | Anillo de las horas |
| Callout | Horizonte | Horizonte |
| Callout | Zénite | Cenit |
| Callout | Curva de altura | Curva de altura |
| Callout | Trópico de Capricórnio | Trópico de Capricornio |
| Fact | Latitude | Latitud |
| Fact | Longitude (value ends in «O» for *oeste*, or «E») | Longitud |
| Fact | Raio da placa | Radio de la placa |
| Fact | Diâmetro do corpo | Diámetro del cuerpo |
| Fact | Raio do horizonte | Radio del horizonte |
| Fact | Do centro ao zénite | Del centro al cenit |
| Fact | Estrelas na aranha A | Estrellas en la araña A |
| Fact | Estrelas na aranha B | Estrellas en la araña B |

## 6. «As peças»

In `parts-section.html`, `parts-section.ts`, `exploded-view.html` and `exploded-view.ts`. The part names do not change. The notes now say what each part is for.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Heading | As peças | As peças | Las piezas |
| Lead | Um atache junta-as pelo centro. A régua e a aranha rodam na frente, a alidade roda no verso. Das duas aranhas, só precisa de uma. | Um atache, que é um prego de latão com duas pernas, junta tudo pelo centro. Na frente rodam a régua e a aranha, que é o mapa das estrelas. No verso roda a alidade. Há duas aranhas, mas só precisas de uma. | Un encuadernador, que es un clavo de latón con dos patas, lo une todo por el centro. En la cara delantera giran la regla y la araña, que es el mapa de las estrellas. En el dorso gira la alidada. Hay dos arañas, pero solo necesitas una. |
| Régua | Na frente, por cima | Na frente, marca a hora | En la cara delantera, marca la hora |
| Aranha A | Película transparente | Mapa das estrelas, em película | Mapa de las estrellas, en película |
| Aranha B | Cartolina recortada | Mapa das estrelas, em cartolina | Mapa de las estrellas, en cartulina |
| Frente | Corpo com a placa do concelho | Horas à volta, placa ao centro | Horas alrededor, placa en el centro |
| Verso | Escalas de altura, signos e datas | Escalas de altura, signos e datas | Escalas de altura, signos y fechas |
| Alidade | No verso, com as miras | No verso, mede alturas com as miras | En el dorso, mide alturas con las miras |
| Text alternative of each drawing | Desenho da peça: {peça} | No change | Dibujo de la pieza: {pieza} |
| Name of the list of drawings, for screen readers | None | Desenhos das peças | Dibujos de las piezas |
| 3D view: name of the list of names, for screen readers | None | Nomes das peças | Nombres de las piezas |
| 3D view: text alternative | None | Vista explodida do astrolábio ({concelho}): as peças, afastadas umas das outras ao longo do atache. | Vista despiezada del astrolabio ({municipio}): las piezas, separadas unas de otras a lo largo del encuadernador. |
| 3D callout | None | Atache: Junta tudo pelo centro | Encuadernador: Lo une todo por el centro |
| 3D callout | None | Régua: Na frente, marca a hora | Regla: En la cara delantera, marca la hora |
| 3D callout | None | Aranha: Mapa das estrelas | Araña: Mapa de las estrellas |
| 3D callout | None | Corpo: Frente e verso, colados num cartão | Cuerpo: Cara delantera y dorso, pegados en un cartón |
| 3D callout | None | Alidade: No verso, mede alturas com as miras | Alidada: En el dorso, mide alturas con las miras |

On a narrow screen the 3D view shows the names alone. The notes are still read by screen readers.

## 7. «Como fazer»

In `make-section.html` and `make-section.ts`. Only the texts marked "web only" and step 4 differ from the PDF.

### Lead, warning and headings

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Heading | Como fazer | Como fazer | Cómo hacerlo |
| Lead, web only | Um astrolábio planisférico é um mapa do céu que roda. Com ele pode medir a altura dos astros e saber as horas pelo Sol ou pelas estrelas. | Imprime, recorta, cola e junta tudo. Não precisas de saber astronomia para o montar. **Cortar o cartão com o x-ato é trabalho para um adulto.** | Imprime, recorta, pega y júntalo todo. No necesitas saber astronomía para montarlo. **Cortar el cartón con el cúter es trabajo para un adulto.** |
| Sun warning | Nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada. | **Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada.** | **Nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada.** |
| Subheading | Materiais | Materiais | Materiales |
| Subheading | Escolha uma aranha: só precisa de uma | Escolhe uma aranha: só precisas de uma | Elige una araña: solo necesitas una |
| Subheading | Passos | Passos | Pasos |
| Label above the print settings | Impressão | Impressão | Impresión |

The Sun warning keeps its place, before the materials, and its emphasis.

### Materials

The same as on page 1 of the PDF. Only one line changes.

| Text now | New text | Spanish |
| --- | --- | --- |
| 6 folhas de papel normal (80 a 120 g/m²): 2 para as peças e 4 para os textos (mais 1, se quiseres a capa) | No change | 6 hojas de papel normal (80 a 120 g/m²): 2 para las piezas y 4 para los textos (más 1, si quieres la portada) |
| Cartolina de 200 a 300 g/m²: 1 folha, ou 2 com a aranha B. Veja o máximo que a sua impressora aceita | Cartolina de 200 a 300 g/m²: 1 folha, ou 2 com a aranha B. Vê o máximo que a tua impressora aceita | Cartulina de 200 a 300 g/m²: 1 hoja, o 2 con la araña B. Mira el máximo que acepta tu impresora |
| 1 folha de película transparente, só para a aranha A | No change | 1 hoja de película transparente, solo para la araña A |
| Cartão rígido de 1,5 a 2 mm, com pelo menos 20 × 23 cm | No change | Cartón rígido de 1,5 a 2 mm, de al menos 20 × 23 cm |
| 1 atache (prego de latão com duas pernas que se abrem), com pernas de 20 a 30 mm | No change | 1 encuadernador (clavo de latón con dos patas que se abren), con patas de 20 a 30 mm |
| 2 anilhas com 20 mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache | No change | 2 arandelas de 20 mm de diámetro como máximo, con un agujero más pequeño que la cabeza del encuadernador |
| Cola em stick, fita-cola transparente e 50 cm de fio | No change | Pegamento en barra, cinta adhesiva transparente y 50 cm de hilo |
| **Ferramentas:** tesoura, x-ato, régua de metal, base de corte, agulha grossa e dois alfinetes. Para testar: um peso pequeno, como uma porca. | No change | **Herramientas:** tijeras, cúter, regla de metal, base de corte, aguja gruesa y dos alfileres. Para probar: un peso pequeño, como una tuerca. |
| **Dificuldade:** média. Cortar o cartão com o x-ato é trabalho para um adulto. | No change | **Dificultad:** media. Cortar el cartón con el cúter es trabajo para un adulto. |

### The two retes

The same as on page 1 of the PDF, except for the first line, which is web only.

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Line under the subheading, web only | None | As duas mostram o céu da mesma maneira. Mudam o material, o número de estrelas e o trabalho. | Las dos muestran el cielo de la misma manera. Cambian el material, el número de estrellas y el trabajo. |
| Name A | A: película (página 4) | No change | A: película (página 4) |
| Name B | B: cartolina (página 5) | No change | B: cartulina (página 5) |
| Label | Precisa de | Precisas de | Necesitas |
| A | Película própria para a sua impressora, ou uma loja de cópias | Película própria para a tua impressora, ou uma loja de cópias | Película adecuada para tu impresora, o una copistería |
| B | Cartolina e x-ato | No change | Cartulina y cúter |
| Label | Estrelas | No change | Estrellas |
| A | Muitas, com as linhas das constelações | No change | Muchas, con las líneas de las constelaciones |
| B | {estrelas} estrelas brilhantes, quase todas na ponta de um bico | No change | {estrellas} estrellas brillantes, casi todas en la punta de un pico |
| Label | Trabalho | No change | Trabajo |
| A | Recortar um círculo | No change | Recortar un círculo |
| B | Recortar {aberturas} aberturas | No change | Recortar {aberturas} aberturas |
| Label | Dificuldade | No change | Dificultad |
| A | Fácil | No change | Fácil |
| B | Média, com ajuda de um adulto | No change | Media, con ayuda de un adulto |

Keep the two numbers counted from the drawing, and the dash «—» until they are known.

### Steps

The headings of the PDF, in the same order. Only step 4 is longer on the web, because the PDF gives that warning in the text of the step.

| # | Text now | New text | Spanish |
| --- | --- | --- | --- |
| 1 | Imprimir e verificar | Imprime e confirma os 100 mm | Imprime y comprueba los 100 mm |
| 2 | Colar o verso | Cola o verso | Pega el dorso |
| 3 | Alinhar a frente | Alinha e cola a frente | Alinea y pega la cara delantera |
| 4 | Recortar o corpo | Recorta o corpo (trabalho para um adulto) | Recorta el cuerpo (trabajo para un adulto) |
| 5 | Fazer a aranha: só uma | Faz a aranha: só uma | Haz la araña: solo una |
| 6 | Régua e alidade | Recorta a régua e a alidade | Recorta la regla y la alidada |
| 7 | Miras | Faz as miras | Haz las miras |
| 8 | Juntar tudo | Junta tudo | Júntalo todo |
| 9 | Pôr o fio | Põe o fio | Pon el hilo |

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Under the steps | O PDF explica cada passo, com desenhos. | O PDF explica os passos um a um e traz desenhos para ajudar. | El PDF explica los pasos uno a uno y trae dibujos para ayudar. |
| Next paragraph, new | None | **E depois?** O astrolábio dá a hora solar, que não é a do relógio. O PDF traz uma tabela para passares de uma para a outra e os primeiros passos com uma estrela. O guia para usar o Sol vem em breve. Não esperes acertar ao minuto: é um instrumento de papel. | **¿Y después?** El astrolabio da la hora solar, que no es la del reloj. El PDF trae una tabla para pasar de una a otra y los primeros pasos con una estrella. La guía para usar el Sol llegará pronto. No esperes acertar al minuto: es un instrumento de papel. |

The new paragraph balances the hero, which says that the astrolabe tells the time without saying which time or how exactly.

## 8. Footer and drawings

| Where | Text now | New text | Spanish |
| --- | --- | --- | --- |
| Notice | Projeto educativo e sem fins lucrativos. Este site foi construído com recurso a inteligência artificial (IA), pelo que pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não use este astrolábio para navegação nem para decisões de segurança. Nunca olhe diretamente para o Sol, nem através das miras. | Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras. | Proyecto educativo y sin ánimo de lucro. Este sitio se ha construido con la ayuda de inteligencia artificial (IA), así que puede contener errores. Los cálculos se han verificado, pero la precisión depende de la impresión y del montaje. No uses este astrolabio para navegar ni para tomar decisiones de seguridad. Nunca mires directamente al Sol, ni a través de las miras. |
| Sun warning drawn on the back | Nunca olhe para o Sol através das miras. Use só a sombra ou a luz projetada. | Nunca olhes para o Sol através das miras. Usa só a sombra ou a luz projetada. | Nunca mires al Sol a través de las miras. Usa solo la sombra o la luz proyectada. |
| Author line, data credits, GitHub, LinkedIn, Licenças de terceiros | As they are | No change, word for word | — |

The file name of the PDF, `astrolabio-{slug}.pdf`, does not change either: it names the instrument.

## 9. Checks on what the page claims

| Claim | Basis |
| --- | --- |
| Free, no sign-up | There is no payment, account, form or login in `src/`. The PDF is made in the browser. Paper and materials do cost money, so say that the PDF is free, never that everything is |
| Tells the time by day and by night | Altitude of the Sun by day, through its shadow, or of a star at night. It needs a clear sky, and gives solar time |
| «Sem pilhas nem Internet» | True of the paper instrument. The website does need the Internet |
| «Feito para o teu concelho» | The plate is calculated for the municipality's latitude. Both retes are the same for all of Portugal |
| Mede alturas | The altitude scale and alidade of the back |
| Numbers of stars and openings | Counted by the code |
| Assembly time | Not given: nobody has measured it |

## 10. The plan drawing (2026-12-28)

New or changed texts of the redesign. Where this section and an earlier one differ, this one holds.

| Where | Text | Spanish |
| --- | --- | --- |
| Header, example, in brackets | Exemplo: {concelho} · {latitude} | Ejemplo: {municipio} · {latitud} |
| Header, municipality chosen | {concelho} · {latitude} | {municipio} · {latitud} |
| Print settings in short, heading | Antes de imprimir | Antes de imprimir |
| Fact 1 | A4: só de um lado | A4: por una sola cara |
| Fact 2 | 100 %: escala: nunca «ajustar à página» | 100 %: escala: nunca «ajustar a la página» |
| Fact 3 | 0: Margens: nenhumas | 0: Márgenes: ninguno |
| Fact 4 | 100 mm: mede a escala da página 2 (na impressora, escreve 3) antes da cartolina ou película | 100 mm: mide la escala de la página 2 (en la impresora, escribe 3) antes de la cartulina o la película |
| Large number | Latitude: {latitude} · a placa é calculada para aqui | Latitud: la placa se calcula para aquí |
| Large number | Diâmetro: 19 cm · o corpo, sem o suporte | Diámetro: el cuerpo, sin el soporte |
| Large number | Estrelas: {estrelas} · na aranha de cartolina | Estrellas: en la araña de cartulina |
| 3D view, hint, in brackets | Arrasta para girar | Arrastra para girar |
| 3D view, label, in brackets | 5 peças · 1 eixo | 5 piezas · 1 eje |
| Materials, large numbers | 6 folhas de papel normal · 2 folhas de cartolina, no máximo · 1 folha de película transparente · 1 cartão rígido, 20 × 23 cm · 1 atache · 2 anilhas | 6 hojas de papel normal · 2 hojas de cartulina, como máximo · 1 hoja de película transparente · 1 cartón rígido · 1 encuadernador · 2 arandelas |
| Under paper | De 80 a 120 g/m²: 2 para as peças e 4 para os textos (mais 1, se quiseres a capa) | De 80 a 120 g/m²: 2 para las piezas y 4 para los textos (más 1, si quieres la portada) |
| Under card | De 200 a 300 g/m²: 1 folha, ou 2 com a aranha B. Vê o máximo que a tua impressora aceita | De 200 a 300 g/m²: 1 hoja, o 2 con la araña B. Mira el máximo que acepta tu impresora |
| Under film | Só para a aranha A | Solo para la araña A |
| Under board | De 1,5 a 2 mm, com pelo menos esse tamanho | De 1,5 a 2 mm, al menos de ese tamaño |
| Under split pin | Prego de latão com duas pernas que se abrem, de 20 a 30 mm | Clavo de latón con dos patas que se abren, de 20 a 30 mm |
| Under washers | Com 20 mm de diâmetro, no máximo, e um furo mais pequeno do que a cabeça do atache | De 20 mm de diámetro como máximo, con un agujero más pequeño que la cabeza del encuadernador |
| After the materials | E ainda: cola em stick, fita-cola transparente e 50 cm de fio. | Y además: pegamento en barra, cinta adhesiva transparente y 50 cm de hilo. |
| The two retes, boxes | A · Película · página 4; B · Cartolina · página 5; between them: ou | A · Película; B · Cartulina; o |
| Subheading of the steps | Nove passos | Nueve pasos |
| Exploded view, name of the body | Corpo: Frente e verso, colados num cartão | Cuerpo: cara delantera y dorso, pegados en un cartón |
| Footer, large | Astrolab | Astrolab |

The drawings of the steps and of the two retes are decoration: they have an empty text alternative, and the words beside them say what they show.

## For a native speaker

| Phrase | Question |
| --- | --- |
| Que horas são? Pergunta às estrelas. | Does it sound natural and inviting? |
| um mapa do céu que roda e te dá as horas | Is «te dá as horas» fine here, or is «te diz as horas» better? |
| Cria o teu astrolábio grátis | Is «grátis» clear at the end, or is alternative A better? As an adverb it is in the [Priberam dictionary](https://dicionario.priberam.org/gr%C3%A1tis) |
| Não deu para carregar / criar / mostrar | Friendly enough, or too casual for an error? The neutral option is «Não foi possível» |
| Espera um bocadinho | Warm, or childish? |
| Antes de o imprimires; para criares; para passares | Personal infinitives: correct and natural? |
| Vamos a isso! | On page 1 of the PDF: inviting, or forced? |
| Se tudo bate certo, parabéns | At the end of the checks in the PDF: natural? |
| Só depois de colada é que a recortas pela linha | Step 6 of the PDF: is the order clear? |
| Imprime, Recorta, Roda, Corta, Cola | They look the same as «ele recorta» or the noun «cola». Is any instruction of the PDF ambiguous? |
| Margens: nenhumas | Which word do print dialogs in Portuguese use? It should match |
| Já está! | Natural for «it's ready»? |
| E depois? | Could it sound like «so what?» |
| atache, x-ato, anilhas, película | Are these the everyday words in a stationery shop? |

## 11. The page «Aprende» and two notices (2026-12-29)

Where this section and an earlier one differ, this one holds: the header no longer names the municipality (first two rows of section 10).

| Where | Text | Spanish |
| --- | --- | --- |
| Header link, in brackets, both pages | Aprende | Aprende |
| `<title>` of `/aprender` | Aprende a usar o teu astrolábio · Astrolab | Aprende a usar tu astrolabio · Astrolab |
| `description` of `/aprender` | Aprende a usar um astrolábio: experimenta no ecrã com o astrolábio do teu concelho, roda as peças e lê a altura, o lugar do Sol e as horas. | Aprende a usar un astrolabio: prueba en la pantalla con el astrolabio de tu municipio, gira las piezas y lee la altura, el lugar del Sol y la hora. |
| Title | Aprende a usar o teu astrolábio | Aprende a usar tu astrolabio |
| Line under it | Experimenta primeiro aqui. Depois, faz lá fora com o teu. | Prueba primero aquí. Después, hazlo fuera con el tuyo. |
| Note, no municipality | Estás a ver o exemplo do Porto. Escolhe o teu concelho para aprenderes com o teu céu. | Estás viendo el ejemplo de Oporto. Elige tu municipio para aprender con tu cielo. |
| Label, municipality chosen | {concelho} · {latitude} | {municipio} · {latitud} |
| Side title | Experimenta | Prueba |
| Sun warning | Nunca olhes para o Sol, nem através das miras nem ao longo da alidade. Olha só para a sombra e para a mancha de luz. Fica sempre com o Sol nas tuas costas ou de lado. | Nunca mires al Sol, ni a través de las miras ni a lo largo de la alidada. Mira solo la sombra y la mancha de luz. Quédate siempre con el Sol a tu espalda o de lado. |
| Heading | Roda as peças | Gira las piezas |
| Text | Na frente, roda a aranha, que é o mapa do céu: o lugar do Sol sobe e desce pelas curvas de altura. Põe a régua sobre ele para leres a hora solar. | En la cara delantera, gira la araña, que es el mapa del cielo: el lugar del Sol sube y baja por las curvas de altura. Pon la regla sobre él para leer la hora solar. |
| Text | No verso, roda a alidade para leres uma altura. Muda a data para veres onde está o Sol no zodíaco. | En el dorso, gira la alidada para leer una altura. Cambia la fecha para ver dónde está el Sol en el zodiaco. |
| Side control | Lado do astrolábio (for screen readers) · Frente · Verso | Lado del astrolabio · Cara delantera · Dorso |
| Sliders | Aranha · Régua · Alidade · Data | Araña · Regla · Alidada · Fecha |
| Slider values | Sol a {altura}° de altura, a leste (a oeste) · Sol abaixo do horizonte, a leste · Lugar do Sol a leste · Hora solar {h:mm} · Altura {altura}° · {dia} de {mês}, Sol em {signo} {grau}° | Sol a {altura}° de altura, al este (al oeste) · Sol bajo el horizonte, al este · Lugar del Sol al este · Hora solar · Altura · {día} de {mes}, Sol en {signo} {grado}° |
| Hints | Arrasta ou usa os controlos · Com o dedo, começa a arrastar para o lado. | Arrastra o usa los controles · Con el dedo, empieza a arrastrar hacia un lado. |
| Legend | Lugar do Sol · Curva da sua altura · Luz do Sol | Lugar del Sol · Curva de su altura · Luz del Sol |
| Text alternative of the astrolabe | Astrolábio virtual (exemplo: {concelho}): a frente (o verso). | Astrolabio virtual (ejemplo: {municipio}): la cara delantera (el dorso). |
| Drawing not ready | A desenhar o astrolábio… | Dibujando el astrolabio… |
| Drawing failed | Não deu para mostrar o desenho. Recarrega a página. | No se pudo mostrar el dibujo. Recarga la página. |
| Name of the list of readings | Leituras | Lecturas |
| Box 1 | Altura do Sol · no lugar do Sol, na placa (na ponta de cima da alidade) · abaixo do horizonte | Altura del Sol · en el lugar del Sol, en la placa (en la punta de arriba de la alidada) · bajo el horizonte |
| Box 2 | Lugar do Sol · {signo} · {dia} de {mês} | Lugar del Sol |
| Box 3 | Hora solar · na ponta da régua | Hora solar · en la punta de la regla |
| Box 4 | Hora do relógio · soma {h:mm} da tabela | Hora del reloj · suma {h:mm} de la tabla |
| Hidden reading, for screen readers | por descobrir | por descubrir |
| Button | Agora | Ahora |
| Under the button | Põe o céu deste momento sobre {concelho}. · «Agora» mostra o céu deste momento. Precisa do teu concelho. | Pone el cielo de este momento sobre {municipio}. · «Ahora» muestra el cielo de este momento. Necesita tu municipio. |
| Yellow warning | Falta o concelho. Escolhe um na lista para usares o teu céu. | Falta el municipio. Elige uno de la lista para usar tu cielo. |
| Result of «Agora» | Céu de agora em {concelho}, às {hh:mm}. | Cielo de ahora en {municipio}, a las {hh:mm}. |
| Added, Sun down | O Sol está abaixo do horizonte: não há sombra para medir. | El Sol está bajo el horizonte: no hay sombra que medir. |
| Added, poor hour | Não é boa hora para medir o Sol: um erro pequeno na altura dá um erro grande na hora. | No es buena hora para medir el Sol: un error pequeño en la altura da un error grande en la hora. |
| «Como fazer», box of rete B | De 17 de novembro a 25 de janeiro, não dá para ler as horas pelo Sol. | Del 17 de noviembre al 25 de enero no se puede leer la hora por el Sol. |
| «E depois?», new sentence | Depois da meia-noite, usa a data em que a noite começou, na alidade e na tabela. | Después de medianoche, usa la fecha en la que empezó la noche, en la alidada y en la tabla. |

The list, its loading and error texts are those of the first page.

## 12. Lessons 1 and 3 on «Aprende» (2026-12-29)

Where this section and section 11 differ, this one holds: the side title is now the name of the lesson, the two «Roda as peças» paragraphs are gone, and the box notes are those below.

Braces stand for numbers and names that the app calculates. «mine» in the last column marks a sentence that is not taken from `docs/lessons-method.md` or the mockups, for the expert to check.

| Where | Text | Spanish | Source |
| --- | --- | --- | --- |
| Name of the path | Caminho das seis lições | Camino de las seis lecciones | mine |
| Lessons | Conhece o teu astrolábio · Mede uma altura · As horas pelo Sol · As horas por uma estrela · Quando nasce e se põe o Sol · O céu desta noite | Conoce tu astrolabio · Mide una altura · La hora por el Sol · La hora por una estrella · Cuándo sale y se pone el Sol · El cielo de esta noche |  |
| Lesson not ready | em breve | próximamente |  |
| Step list name · counter | Passos da lição · Lição {n} · passo {k} de {total} | Pasos de la lección · Lección {n} · paso {k} de {total} |  |
| L1, before | Começa pela placa. Tirámos a aranha e a régua, para a veres bem. | Empieza por la placa. Quitamos la araña y la regla para que la veas bien. | mine |
| L1 step 1 | O horizonte · A linha mais grossa. · Acima desta linha está o céu que podes ver. Abaixo está o que fica escondido. Aqui o sul (S) fica em cima e o leste (E) à esquerda, ao contrário dos mapas. | El horizonte · La línea más gruesa. · Encima de esta línea está el cielo que puedes ver. Debajo queda lo escondido. Aquí el sur (S) queda arriba y el este (E) a la izquierda, al revés que en los mapas. | mine |
| L1 question 1 | Encontra o horizonte, a linha mais grossa. De que lado nasce o Sol? · Lado · E, à esquerda · O, à direita | Encuentra el horizonte, la línea más gruesa. ¿Por qué lado sale el Sol? |  |
| L1 step 2 | O zénite · O ponto por cima da tua cabeça. · O ponto aceso é o zénite. | El cenit · El punto sobre tu cabeza. · El punto encendido es el cenit. | mine (last sentence) |
| L1 question 2 | Procura o zénite, o ponto por cima da tua cabeça. A que altura está? | Busca el cenit, el punto sobre tu cabeza. ¿A qué altura está? |  |
| L1 step 3 | As curvas de altura · Uma curva para cada altura. · Cada curva junta os pontos do céu que estão à mesma altura. | Las curvas de altura · Una curva para cada altura. · Cada curva une los puntos del cielo que están a la misma altura. | mine |
| L1 question 3 | Que curva de altura passa pelo centro? É a altura da Estrela Polar, mais ou menos. | ¿Qué curva de altura pasa por el centro? Es la altura de la Polar, más o menos. |  |
| L1 step 4 | O Sol ao meio-dia · No dia mais longo e no mais curto. · Os círculos acesos são os caminhos do Sol nesses dois dias: o pequeno é o do dia mais longo, o grande é o do mais curto. Ao meio-dia solar, o Sol está na linha vertical, para cima do centro. | El Sol al mediodía · El día más largo y el más corto. · Los círculos encendidos son los caminos del Sol esos dos días: el pequeño es el del día más largo y el grande, el del más corto. Al mediodía solar, el Sol está en la línea vertical, por encima del centro. | expert |
| L1 question 4 | A que altura chega o Sol ao meio-dia solar, no dia mais longo? E no mais curto? | ¿A qué altura llega el Sol al mediodía solar el día más largo? ¿Y el más corto? |  |
| L1 step 5 | O anel das horas · À volta de tudo. · O anel de fora mostra as horas solares. | El anillo de las horas · Alrededor de todo. · El anillo de fuera muestra las horas solares. | mine |
| L1 question 5 | No anel das horas, que hora está em cima? Quanto vale cada traço pequeno? · Hora em cima · Minutos de cada traço | En el anillo de las horas, ¿qué hora está arriba? ¿Cuánto vale cada raya pequeña? |  |
| L1 step 6 | O verso · O calendário e o zodíaco. · No verso, o calendário diz-te em que lugar do zodíaco está o Sol em cada dia. Põe a borda reta da alidade, a que passa pelo centro, numa data e lê o signo e o grau na mesma ponta. | El dorso · El calendario y el zodiaco. · En el dorso, el calendario te dice en qué lugar del zodiaco está el Sol cada día. Pon el borde recto de la alidada, el que pasa por el centro, en una fecha y lee el signo y el grado en la misma punta. | mine |
| L1 question 6 | No verso, procura o dia 1 de maio. Em que signo e grau está o Sol? | En el dorso, busca el 1 de mayo. ¿En qué signo y grado está el Sol? |  |
| L1, after each answer but 3 | No teu astrolábio de papel, faz o mesmo. | En tu astrolabio de papel, haz lo mismo. | mine |
| L1 answers | Do lado E, à esquerda. · 90°. · {φ}°, mais ou menos. · {a}° no dia mais longo e {b}° no mais curto. · Em cima está o 12, o meio-dia. Cada traço pequeno vale 5 minutos. · {signo}, {grau}°. | Del lado E, a la izquierda. · … más o menos. · … el día más largo y … el más corto. · Arriba está el 12, el mediodía. Cada raya pequeña vale 5 minutos. | mine (wording) |
| L1 last button | Lição 3: As horas pelo Sol | Lección 3: La hora por el Sol |  |
| L3, before | Escolhe um sítio com sol e sem vento. Vê se a hora é boa: longe do meio-dia solar. Precisas do astrolábio, da tabela das horas (página 9) e de um lápis. | Elige un sitio con sol y sin viento. Mira si la hora es buena: lejos del mediodía solar. Necesitas el astrolabio, la tabla de horas (página 9) y un lápiz. |  |
| L3, before | Aqui no ecrã treinas com um exemplo: é 11 de agosto e já é de tarde. | Aquí en la pantalla practicas con un ejemplo: es 11 de agosto y ya es por la tarde. | mine |
| L3, when to measure | Quando medir? O meio-dia solar é às 12:00 mais o valor da tabela. Não meças nas duas horas antes nem nas duas horas depois. De novembro a janeiro, deixa duas horas e meia. Perto do meio-dia, a altura do Sol quase não muda, e um erro pequeno na altura dá um erro grande na hora. | ¿Cuándo medir? El mediodía solar es a las 12:00 más el valor de la tabla. No midas en las dos horas anteriores ni en las dos posteriores. De noviembre a enero, deja dos horas y media. Cerca del mediodía la altura del Sol casi no cambia, y un error pequeño en la altura da un error grande en la hora. |  |
| L3, horizon | Também não meças com o Sol quase no horizonte: a mancha de luz fica fraca, e há casas e árvores à frente. (now in «Agora lá fora») | Tampoco midas con el Sol casi en el horizonte: la mancha de luz se ve débil y hay casas y árboles delante. |  |
| L3, card rete | Tens a aranha de cartolina? De 17 de novembro a 25 de janeiro, não dá para ler as horas pelo Sol. A cartolina tapa as curvas no lugar do Sol. Nesses dias, faz esta lição no ecrã e, lá fora, experimenta as horas por uma estrela. Com a aranha A, de película, podes fazer a lição todo o ano. | ¿Tienes la araña de cartulina? Del 17 de noviembre al 25 de enero no se puede leer la hora por el Sol. La cartulina tapa las curvas en el lugar del Sol. Esos días, haz esta lección en la pantalla y, fuera, prueba la hora por una estrella. Con la araña A, de película, puedes hacerla todo el año. | mine (last sentence; second adapted) |
| L3 step 1 | Mede a altura do Sol · Pela sombra, sem olhares para o Sol. · É no verso que se mede. Lá fora, faz assim: | Mide la altura del Sol · Por la sombra, sin mirar al Sol. · Se mide en el dorso. Fuera, hazlo así: | mine (last two sentences) |
| L3 step 1, parts | Pendura-o. · Põe-no de perfil para o Sol. · Põe a mira «Orifício» em cima. · Segue a sombra. · Leva a luz ao alvo. · Lê a altura. (texts of section 1 of the method; the last ends «Anota a altura e a hora do teu relógio, para comparares no fim.») | Cuélgalo. · Ponlo de perfil al Sol. · Pon la mira «Orificio» arriba. · Sigue la sombra. · Lleva la luz a la diana. · Lee la altura. |  |
| L3 question 1 | A linha tracejada do meio é a luz do Sol. Roda a alidade até essa luz passar pelos retângulos das duas pontas, onde ficam as miras. Que altura marca a ponta de cima? | La línea discontinua del medio es la luz del Sol. Gira la alidada hasta que esa luz pase por los rectángulos de las dos puntas, donde van las miras. ¿Qué altura marca la punta de arriba? | expert |
| L3 step 2 | Procura o lugar do Sol · No verso, põe a alidade na data de hoje. · No verso, põe a borda da alidade na data de hoje. Na mesma ponta, lê o signo e o grau. | Busca el lugar del Sol · En el dorso, pon el borde de la alidada en la fecha de hoy. En la misma punta, lee el signo y el grado. |  |
| L3 question 2 | Põe a alidade em 11 de agosto. Em que signo e grau está o Sol? · Signo · Grau · Escolhe | Pon la alidada en el 11 de agosto. ¿En qué signo y grado está el Sol? | mine (first sentence) |
| L3 step 3 | Roda a aranha · O lugar do Sol toca a curva da altura. · Na frente, procura esse signo e esse grau na borda graduada do círculo do zodíaco. Roda a aranha até esse ponto tocar a curva da altura que mediste. De manhã, usa o lado E, à esquerda. De tarde, usa o lado O, à direita. As curvas vão de 5 em 5 graus: entre duas, calcula a olho. · É manhã ou tarde? … No exemplo, é por volta das {h}. Se tiveres dúvidas, espera dez minutos e mede de novo: se o Sol subiu, usa o lado E. | Gira la araña · … De mañana usa el lado E, a la izquierda; de tarde, el lado O, a la derecha. · ¿Es mañana o tarde? En el ejemplo, hacia las {h}. |  |
| L3 question 3 | No exemplo, o Sol está a {altura} e é de tarde. Roda a aranha até o lugar do Sol tocar essa curva, do lado certo. | En el ejemplo, el Sol está a {altura} y es por la tarde. Gira la araña hasta que el lugar del Sol toque esa curva, del lado correcto. | mine |
| L3 step 4 | Lê a hora solar · Põe a régua sobre o lugar do Sol. · Sem mexeres na aranha, põe a borda da régua sobre o lugar do Sol. A ponta desse lado marca a hora solar no anel. Cada traço pequeno vale 5 minutos. | Lee la hora solar · Sin mover la araña, pon el borde de la regla sobre el lugar del Sol. La punta de ese lado marca la hora solar. Cada raya pequeña vale 5 minutos. |  |
| L3 question 4 | Põe a régua no lugar do Sol. Que hora solar lês? | Pon la regla en el lugar del Sol. ¿Qué hora solar lees? | mine |
| L3 step 5 | Passa para a hora do relógio · Soma o valor da tabela do PDF. · Soma o valor da tabela para a data mais próxima. Já está! | Pasa a la hora del reloj · Suma el valor de la tabla para la fecha más próxima. ¡Listo! |  |
| L3 question 5 | Para 11 de agosto, a tabela diz {tabela}. Que hora marca o relógio? | Para el 11 de agosto, la tabla dice {tabla}. ¿Qué hora marca el reloj? | mine |
| L3, after step 5 | Para acertares melhor: mede duas vezes · Mede outra vez, ao contrário. Vira o astrolábio, para o Sol ficar do outro lado, e repete as partes 2 a 6 do passo 1, sem demora. Soma as duas alturas e divide por dois. | Para acertar mejor: mide dos veces · Mide otra vez, al revés. Gira el astrolabio para que el Sol quede del otro lado y repite las partes 2 a 6 del paso 1, sin demora. Suma las dos alturas y divide entre dos. | mine (heading) |
| Practice box | Experimenta tu · Confirmar · Ver a resposta · Resposta: … | Prueba tú · Comprobar · Ver la respuesta · Respuesta |  |
| Feedback, right and wrong | Certo! · Ainda não. Tenta outra vez. | ¡Correcto! · Todavía no. Inténtalo otra vez. | mine |
| Feedback, unreadable | Escreve a resposta assim: {exemplo}. · Escolhe o signo e escreve o grau. | Escribe la respuesta así. · Elige el signo y escribe el grado. | mine |
| Feedback, zodiac | O signo está certo. Conta outra vez os graus na escala do zodíaco. · Vê outra vez a data e lê na mesma ponta da alidade. | El signo está bien. Cuenta otra vez los grados. · Mira otra vez la fecha y lee en la misma punta. | mine |
| Feedback, rete | Quase! Puseste o Sol do lado E, mas neste exemplo já é de tarde. Experimenta o lado O. · Ainda não. Leva o lugar do Sol até à curva acesa. | ¡Casi! Pusiste el Sol del lado E, pero en este ejemplo ya es tarde. · Lleva el lugar del Sol hasta la curva encendida. | adapted · mine |
| Feedback, time | Essa é a hora solar. Falta somar o valor da tabela. · Leste a outra ponta da régua. Usa a que está em cima do lugar do Sol. · Vê outra vez a curva: as curvas vão de 5 em 5 graus. · A tabela já inclui a hora de verão. Não somes mais uma hora. · Não é bem essa. Revê o lado da placa e a ponta da régua. | Esa es la hora solar. Falta sumar la tabla. · Leíste la otra punta. · Mira otra vez la curva. · La tabla ya incluye el horario de verano. · No es esa. Revisa el lado y la punta. | first two from the method; rest mine |
| Box notes | medida no verso · {signo} · 11 de agosto · na ponta da régua · soma {h:mm} da tabela · passo {n} · 1 de maio · do céu de agora | medida en el dorso · en la punta de la regla · suma de la tabla · paso · del cielo de ahora | mine (do céu de agora) |
| Slider values, added | …, a luz cai no alvo · …, no lugar do Sol | …, la luz cae en la diana · …, en el lugar del Sol | mine |
| Text alternative, added | Está aceso: o horizonte (o zénite · as curvas de altura · os caminhos do Sol no dia mais longo e no mais curto, e a linha do meio-dia · o anel das horas · o calendário e o zodíaco). | Está encendido: … | mine |
| Buttons | Passo seguinte · Passo anterior · Voltar ao passo | Paso siguiente · Paso anterior · Volver al paso |  |
| Outdoors, title and text (L3) | Agora lá fora · Leva o teu astrolábio de papel para um sítio com sol e repete os cinco passos. Depois, compara com o relógio. | Ahora fuera · Lleva tu astrolabio de papel a un sitio con sol y repite los cinco pasos. Después compara con el reloj. |  |
| Outdoors, text (L1) | Pega no teu astrolábio de papel e procura nele o que viste aqui: o horizonte, o zénite, o anel das horas e o calendário. | Coge tu astrolabio de papel y busca en él lo que viste aquí. | mine |
| Outdoors, boxes (L3) | Quando medir · de manhã ou à tarde · Hoje ({concelho}), não meças entre as {h1} e as {h2}. · Leva contigo · a tabela da página 9 · e um lápis · Conta com · 15 a 30 minutos · de diferença, nas primeiras vezes | Cuándo medir · por la mañana o por la tarde · Llévate · la tabla de la página 9 y un lápiz · Cuenta con · 15 a 30 minutos de diferencia las primeras veces |  |
| Outdoors, boxes (L1) | Leva contigo · o teu astrolábio · feito para o teu concelho · Procura primeiro · o horizonte · a linha mais grossa da placa | Llévate tu astrolabio, hecho para tu municipio · Busca primero el horizonte | mine |
| Outdoors, no municipality | Falta o concelho. Escolhe um na lista para usares o teu céu. · Escolher o concelho · Podes continuar a lição com o exemplo do Porto. | Falta el municipio. · Elegir el municipio · Puedes seguir la lección con el ejemplo de Oporto. |  |
| Common mistakes, L3 | Erros comuns · Usar o lado errado da placa: E de manhã, O de tarde. · Ler a curva errada: vão de 5 em 5 graus. · Ler a outra ponta da régua, ou a borda que não passa pelo centro. · Esquecer a tabela, ou somar outra vez a hora de verão. · O lugar do Sol não chega à curva? Vê outra vez a data e a altura, ou mede mais longe do meio-dia solar. | Errores comunes · Usar el lado equivocado · Leer la curva equivocada · Leer la otra punta o el borde que no pasa por el centro · Olvidar la tabla o sumar otra vez el horario de verano. · ¿El lugar del Sol no llega a la curva? Mira otra vez la fecha y la altura, o mide más lejos del mediodía solar. | mine |
| Common mistakes, L1 | Ler na outra ponta da alidade. · Enganar-se no mês do calendário. · Ler o número do dia como se fosse o grau do signo. | Leer en la otra punta · Equivocarse de mes en el calendario · Leer el día como si fuera el grado. | mine |

Also changed on 2026-12-30, replacing the rows of section 11 and earlier:

| Where | Text | Spanish |
| --- | --- | --- |
| Under «Agora» | Põe o céu deste momento ({concelho}). | Pone el cielo de este momento ({municipio}). |
| Result of «Agora» | Céu de agora ({concelho}), às {hh:mm}. | Cielo de ahora ({municipio}), a las {hh:mm}. |
| «E depois?», first page | O guia para usar o Sol está em «Aprende». («Aprende» is a link to lesson 3) | La guía para usar el Sol está en «Aprende». |
| PDF, page 9 | No site, em «Aprende», há um guia passo a passo para as horas pelo Sol. | En el sitio, en «Aprende», hay una guía paso a paso para la hora por el Sol. |

The practice of lesson 1 allows 2° in questions 3 and 4, and only 90 for the zenith.

## 13. Fixes after the code review of «Aprende» (2026-12-30)

| Where | Text | Spanish | Note |
| --- | --- | --- | --- |
| While the lessons load | A abrir… | Abriendo… | new |
| Lessons that do not load, title | Não deu para abrir esta página | No se pudo abrir esta página | new |
| Under it | Verifica a ligação à Internet e tenta outra vez. | Comprueba la conexión a Internet e inténtalo otra vez. | new |
| Link | Tentar outra vez | Intentar otra vez | as for the list of concelhos |
| «Confirmar» on the rete while «Agora» is shown | Aqui no ecrã treinas com um exemplo: é 11 de agosto e já é de tarde. | Aquí en la pantalla practicas con un ejemplo: es 11 de agosto y ya es por la tarde. | the sentence before lesson 3 |
| Format hints (replace {exemplo} of section 12) | Escreve a resposta assim: 12,5. · Escreve a resposta assim: 8:05. | Escribe la respuesta así: … | neither is an answer in any concelho |
| Two fields, one unreadable | No campo «{campo}», escreve a resposta assim: 12,5. | En el campo «{campo}», escribe la respuesta así: 12,5. | new |
| Two fields, wrong | Ainda não. Vê outra vez o campo «{campo}». · Ainda não. Vê outra vez os campos «{campo}» e «{campo}». | Todavía no. Revisa el campo «…». · Revisa los campos «…» y «…». | new |
| Zodiac, one missing | Escolhe o signo. · Escreve o grau. | Elige el signo. · Escribe el grado. | new |
| Zodiac, wrong sign (replaces the earlier sentence) | O signo não está certo. Vê outra vez a data e lê na mesma ponta da alidade. | El signo no es correcto. Mira otra vez la fecha y lee en la misma punta de la alidada. | first sentence new |

## 14. «Aprende», batch 1 of the design review (2026-12-30)

| Where | Text | Spanish | Note |
| --- | --- | --- | --- |
| Button beside «Frente / Verso» | Ampliar · Ver tudo | Ampliar · Ver todo | new |
| Buttons beside each slider (names for screen readers) | {Aranha, Régua, Alidade, Data}: um pouco para trás · um pouco para a frente | {Araña, Regla, Alidada, Fecha}: un poco hacia atrás · un poco hacia delante | new |
| What they show | − · + | − · + | |
| Text alternative of the astrolabe, when magnified | Está ampliado. | Está ampliado. | new |
| Legend of the back | Luz do Sol · Mira «Orifício» · Mira «Alvo» | Luz del Sol · Mira «Orificio» · Mira «Diana» | names of the sights of the method |
| Fold before step 1 of lesson 3 | Quando medir? | ¿Cuándo medir? | the question of the paragraph, now its summary |
| Last step of lesson 3, main button | Agora lá fora | Ahora fuera | the title of the section it leads to |

## 15. Batch 2 of the design review (2026-12-30)

| Where | Text | Spanish | Note |
| --- | --- | --- | --- |
| Link at the end of the introduction (was «Imprime o teu.») | Imprime o teu, grátis. | Imprime el tuyo, gratis. | |
| Lesson 3, step 1 | É no verso que se mede. | Se mide en el dorso. | «Lá fora, faz assim:» is gone |
| Fold of the six parts, and the button in «Agora lá fora» | Como se faz lá fora | Cómo se hace fuera | |
| «Agora lá fora», link to the first page | Ainda não tens um? Cria o teu astrolábio grátis | ¿Todavía no tienes uno? Crea tu astrolabio gratis | the second sentence is the link and the title it leads to |
| Under the message that the PDF is ready | Enquanto imprimes, conhece o teu astrolábio | Mientras imprimes, conoce tu astrolabio | |

No share image yet: `docs/images/cover.png` is in English. One in Portuguese is needed, with its `alt`.

**Share image** (`public/share.png`, 1200 × 630, drawn from the same model as the README cover): «Constrói um astrolábio para o teu concelho.» · «Imprime · Monta · Lê o céu». Spanish: Construye un astrolabio para tu municipio · Imprime · Monta · Lee el cielo. Text alternative: «Desenho de um astrolábio, com o nome Astrolab».
