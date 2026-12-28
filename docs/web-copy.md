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
