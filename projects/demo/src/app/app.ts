import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'demo-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <nav aria-label="Codelabs">
      <strong>ngx-codelabs demo</strong>
      @for (lab of labs; track lab.path) {
        <a [routerLink]="lab.path" routerLinkActive="active" ariaCurrentWhenActive="page">
          {{ lab.label }}
        </a>
      }
    </nav>
    <main>
      <router-outlet />
    </main>
  `,
  styleUrl: './app.css',
})
export class App {
  protected readonly labs = [
    { path: '/codelabs/tour', label: 'Feature tour' },
    { path: '/codelabs/claat-sample', label: 'claat sample' },
  ];
}
