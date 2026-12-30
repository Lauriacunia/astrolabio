import { Component, type Type, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Shown when the code of a page does not arrive: without a connection, or in a tab left open while
 * a new version was published.
 */
@Component({
  selector: 'app-load-failed',
  // A plain link: the browser loads the document anew, with the files of today.
  template: `
    <div class="page-section" role="alert">
      <h1 tabindex="-1">Não deu para abrir esta página</h1>
      <p>Verifica a ligação à Internet e tenta outra vez.</p>
      <a [href]="url">Tentar outra vez</a>
    </div>
  `,
  styles: `
    a {
      color: var(--color-violet-blue);
      font-weight: 600;
    }
  `,
})
export class LoadFailed {
  protected readonly url = inject(Router).url;
}

export const orFailure = (loading: Promise<Type<unknown>>): Promise<Type<unknown>> =>
  loading.catch(() => LoadFailed);
