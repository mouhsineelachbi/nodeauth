import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.css',
})
export class App {
  private http = inject(HttpClient);
  protected readonly session = signal<any>(null);
  protected readonly menuOpen = signal(false);
  protected readonly theme = signal<'dark' | 'light'>(
    (localStorage.getItem('theme') as 'dark' | 'light') ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
  );

  constructor() {
    document.documentElement.dataset['theme'] = this.theme();
    document.documentElement.style.colorScheme = this.theme();
    this.http.get('/api/session').subscribe({
      next: (session) => this.session.set(session),
      error: () => this.session.set({ authenticated: false, user: null, isAdmin: false }),
    });
  }

  toggleTheme() {
    const nextTheme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.dataset['theme'] = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
  }

  logout() {
    this.http.post('/api/logout', {}).subscribe(() => {
      this.session.set({ authenticated: false, user: null, isAdmin: false });
      window.location.href = '/';
    });
  }
}
