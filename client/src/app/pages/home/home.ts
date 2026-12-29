import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div>
        <h1>Welcome to My Library</h1>
        <p>Discover, organize, and manage the authors in your collection.</p>
        <a class="button" routerLink="/authors">Browse library</a>
      </div>
    </section>
  `,
})
export class HomeComponent {}
