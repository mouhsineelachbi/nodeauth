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

  constructor() {
    this.http.get('/api/session').subscribe({
      next: (session) => this.session.set(session),
      error: () => this.session.set({ authenticated: false, user: null, isAdmin: false }),
    });
  }

  logout() {
    this.http.post('/api/logout', {}).subscribe(() => {
      this.session.set({ authenticated: false, user: null, isAdmin: false });
      window.location.href = '/';
    });
  }
}
