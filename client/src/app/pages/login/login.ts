import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="card" style="max-width: 520px; margin: 32px auto;">
      <h1>Sign in</h1>
      @if (error()) { <p class="error">{{ error() }}</p> }
      <form (ngSubmit)="submit()">
        <label class="form-field">Email
          <input type="email" name="email" [(ngModel)]="email" required>
        </label>
        <label class="form-field">Password
          <input type="password" name="password" [(ngModel)]="password" minlength="8" required>
        </label>
        <button class="button" type="submit">Sign in</button>
      </form>
      <p>New here? <a routerLink="/signup">Create an account</a></p>
    </div>
  `,
})
export class LoginComponent {
  private http = inject(HttpClient);
  private router = inject(Router);
  email = '';
  password = '';
  error = signal('');

  submit() {
    this.error.set('');
    this.http.post<any>('/api/login', { email: this.email, password: this.password }).subscribe({
      next: () => window.location.href = '/authors',
      error: (response) => this.error.set(response.error?.error || 'Unable to sign in.')
    });
  }
}
