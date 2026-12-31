import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './signup.html',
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
    this.http
      .post('/api/signup', {
        name: this.name,
        username: this.username,
        email: this.email,
        password: this.password,
        confirmPassword: this.confirmPassword,
      })
      .subscribe({
        next: () => (window.location.href = '/authors'),
        error: (response) => this.error.set(response.error?.error || 'Unable to create account.'),
      });
  }
}
