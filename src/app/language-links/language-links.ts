import { Component, computed, inject, LOCALE_ID } from '@angular/core';
import { Router } from '@angular/router';

/** `path` is both the URL segment of each build and the language subtag of its locale. */
const LANGUAGES = [
  { path: 'pt', lang: 'pt-PT', name: 'Português' },
  { path: 'es', lang: 'es', name: 'Español' },
  { path: 'en', lang: 'en', name: 'English' },
];

@Component({
  selector: 'app-language-links',
  template: `
    <nav aria-label="Language" i18n-aria-label="Name of the language navigation">
      <ul>
        @for (language of languages; track language.path) {
          <li>
            <!-- A plain href: each language is a separate build, so it needs a full page load. -->
            <a
              translate="no"
              [href]="'/' + language.path + '/' + urlSuffix()"
              [attr.lang]="language.lang"
              [attr.hreflang]="language.lang"
              [attr.aria-current]="language.path === currentLanguage ? 'page' : null"
              >{{ language.name }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
  styleUrl: './language-links.scss',
})
export class LanguageLinks {
  private readonly router = inject(Router);

  protected readonly languages = LANGUAGES;
  protected readonly currentLanguage = inject(LOCALE_ID).split('-')[0];

  /** Query string and fragment of the current page, such as `?place=porto#parts`. */
  protected readonly urlSuffix = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl;
    // The app has a single page, so the serialized URL only adds a leading slash.
    return url ? this.router.serializeUrl(url).slice(1) : '';
  });
}
