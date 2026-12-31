import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './profile.html',
})
export class ProfileComponent {
  private http = inject(HttpClient);
  profile: any = null;
  timezones: string[] = [];
  error = signal('');
  success = signal('');

  constructor() {
    this.http.get<any>('/api/profile').subscribe({
      next: (data) => {
        this.profile = data.profile;
        this.timezones = data.timezones;
      },
      error: (response) => {
        if (response.status === 401) window.location.href = '/login';
        else this.error.set(response.error?.error || 'Unable to load profile.');
      },
    });
  }

  submit() {
    this.error.set('');
    this.success.set('');
    this.http.post<any>('/api/profile', this.profile).subscribe({
      next: () => this.success.set('Profile updated successfully.'),
      error: (response) => this.error.set(response.error?.error || 'Unable to update profile.'),
    });
  }
}
