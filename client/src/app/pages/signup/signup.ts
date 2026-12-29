import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="card" style="max-width: 520px; margin: 32px auto;">
      <h1>Create account</h1>
      @if (error()) { <p class="error">{{ error() }}</p> }
      <form (ngSubmit)="submit()">
        <label class="form-field">Full name<input name="name" [(ngModel)]="name" required></label>
        <label class="form-field">Username<input name="username" [(ngModel)]="username" required></label>
        <label class="form-field">Email<input type="email" name="email" [(ngModel)]="email" required></label>
        <label class="form-field">Password<input type="password" name="password" [(ngModel)]="password" minlength="8" required></label>
        <label class="form-field">Confirm password<input type="password" name="confirmPassword" [(ngModel)]="confirmPassword" minlength="8" required></label>
        <button class="button" type="submit">Create account</button>
      </form>
      <p>Already have an account? <a routerLink="/login">Sign in</a></p>
    </div>
  `,
})
export class SignupComponent {
  private http = inject(HttpClient);
  name = '';
  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  error = signal('');

  submit() {
    this.http.post('/api/signup', {
      name: this.name, username: this.username, email: this.email,
      password: this.password, confirmPassword: this.confirmPassword
    }).subscribe({
      next: () => window.location.href = '/authors',
      error: (response) => this.error.set(response.error?.error || 'Unable to create account.')
    });
  }
}
