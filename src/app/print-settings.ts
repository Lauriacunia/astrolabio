import { Component, booleanAttribute, input } from '@angular/core';

import { pageNumber, printerPage } from './astrolabe/page-order';

/**
 * The print settings. In full in «Como fazer», and `compact` under the download button, where they
 * must not compete with it.
 */
@Component({
  selector: 'app-print-settings',
  template: `
    <section [attr.aria-labelledby]="headingId()">
      <h3 [id]="headingId()">Antes de imprimir</h3>
      @if (compact()) {
        <ul>
          <li><strong>A4</strong> <span>só de um lado</span></li>
          <li><strong>100&nbsp;%</strong> <span>escala: nunca «ajustar à página»</span></li>
          <li><strong>0</strong> <span>Margens: nenhumas</span></li>
          <li>
            <strong>100&nbsp;mm</strong>
            <span
              >mede a escala da página&nbsp;{{ testPage }} (na impressora, escreve {{ testSheet }})
              antes da cartolina ou película</span
            >
          </li>
        </ul>
      } @else {
        <ul>
          <li>Papel: <strong>A4</strong>, só de um lado (sem frente e verso).</li>
          <li>
            Escala: <strong>100&nbsp;%</strong> («tamanho real»). <strong>Nunca</strong> «ajustar à
            página».
          </li>
          <li>Margens: <strong>nenhumas</strong>.</li>
          <li>
            <strong>Faz um teste:</strong> imprime só a página&nbsp;{{ testPage }} (na impressora,
            escreve {{ testSheet }}) em papel normal e mede a escala desenhada em baixo, de 0 a 100.
            Tem de medir <strong>100&nbsp;mm</strong>. Se não medir, corrige as definições e repete.
            Só depois usa cartolina ou película.
          </li>
        </ul>
      }
    </section>
  `,
  styleUrl: './print-settings.scss',
  host: { '[class.compact]': 'compact()' },
})
export class PrintSettings {
  readonly headingId = input.required<string>();
  readonly compact = input(false, { transform: booleanAttribute });

  /** The page to print as a test: its number on the page, and in the print dialog. */
  protected readonly testPage = pageNumber('front');
  protected readonly testSheet = printerPage('front');
}
