import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './login.html',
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
      next: () => (window.location.href = '/authors'),
      error: (response) => this.error.set(response.error?.error || 'Unable to sign in.'),
    });
  }
}
