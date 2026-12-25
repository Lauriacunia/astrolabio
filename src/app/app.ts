import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { LanguageLinks } from './language-links/language-links';

@Component({
  selector: 'app-root',
  imports: [LanguageLinks],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor() {
    inject(Title).setTitle(
      $localize`:Document title:Astrolabio: a printable astrolabe for your municipality`,
    );
  }
}
