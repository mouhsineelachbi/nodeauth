import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="card" style="max-width: 720px; margin: 0 auto;">
      <h1>Profile</h1>
      @if (error()) { <p class="error">{{ error() }}</p> }
      @if (success()) { <p class="success">{{ success() }}</p> }
      @if (profile) {
        <form (ngSubmit)="submit()">
          <label class="form-field">Username
            <input name="username" [(ngModel)]="profile.username" required>
          </label>
          <label class="form-field">Email
            <input type="email" name="email" [(ngModel)]="profile.email" required>
          </label>
          <label class="form-field">Avatar URL
            <input type="url" name="avatarUrl" [(ngModel)]="profile.avatarUrl">
          </label>
          <label class="form-field">Timezone
            <select name="timezone" [(ngModel)]="profile.timezone">
              @for (timezone of timezones; track timezone) {
                <option [value]="timezone">{{ timezone }}</option>
              }
            </select>
          </label>
          <button class="button" type="submit">Save profile</button>
        </form>
      }
    </div>
  `,
})
export class ProfileComponent {
  private http = inject(HttpClient);
  profile: any = null;
  timezones: string[] = [];
  error = signal('');
  success = signal('');

  constructor() {
    this.http.get<any>('/api/profile').subscribe({
      next: (data) => { this.profile = data.profile; this.timezones = data.timezones; },
      error: (response) => {
        if (response.status === 401) window.location.href = '/login';
        else this.error.set(response.error?.error || 'Unable to load profile.');
      }
    });
  }

  submit() {
    this.error.set('');
    this.success.set('');
    this.http.post<any>('/api/profile', this.profile).subscribe({
      next: () => this.success.set('Profile updated successfully.'),
      error: (response) => this.error.set(response.error?.error || 'Unable to update profile.')
    });
  }
}
