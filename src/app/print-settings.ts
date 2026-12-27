import { Component, input } from '@angular/core';

/** The print settings, which have to be impossible to miss. */
@Component({
  selector: 'app-print-settings',
  template: `
    <section [attr.aria-labelledby]="headingId()">
      <h2 [id]="headingId()">Antes de imprimir</h2>
      <ul>
        <li>Papel <strong>A4</strong>.</li>
        <li>Escala <strong>100&nbsp;%</strong> («tamanho real»). Nunca «ajustar à página».</li>
        <li>Margens: <strong>nenhuma</strong> (sem margens).</li>
        <li>
          Imprima primeiro uma página em papel comum e confirme que a régua mede
          <strong>100&nbsp;mm</strong>, antes de usar cartolina ou película.
        </li>
      </ul>
    </section>
  `,
  styles: `
    section {
      border-top: 2px solid var(--color-violet-blue);
    }

    h2 {
      margin: 0.75rem 0;
      font-size: 1.25rem;
      font-weight: 600;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding-block: 0.6rem;
      border-top: 1px solid var(--color-hairline);
    }
  `,
})
export class PrintSettings {
  readonly headingId = input.required<string>();
}
