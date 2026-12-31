import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './authors.html',
})
export class AuthorsComponent {
  private http = inject(HttpClient);
  authors = signal<any[]>([]);
  bookTypes = signal<string[]>([]);
  showCreate = signal(false);
  error = signal('');
  authorName = '';
  books: any[] = [{ name: '', number: '', type: '' }];
  readonly pageSize = 9;
  page = signal(1);
  pagination = signal({ page: 1, limit: 9, total: 0, totalPages: 1 });

  constructor() {
    this.load();
  }

  load() {
    const params = new URLSearchParams({
      page: String(this.page()),
      limit: String(this.pageSize),
    });
    this.http.get<any>(`/api/authors?${params.toString()}`).subscribe({
      next: (data) => {
        this.authors.set(data.authors);
        if (data.pagination) {
          this.pagination.set(data.pagination);
          this.page.set(data.pagination.page);
        }
        this.bookTypes.set(
          data.bookTypes.length
            ? data.bookTypes
            : [
                'Fiction',
                'Non-fiction',
                'Biography',
                'Fantasy',
                'Science Fiction',
                'Mystery',
                'Romance',
                'History',
                'Poetry',
                'Other',
              ],
        );
      },
      error: (response) => {
        if (response.status === 401) window.location.href = '/login';
        else this.error.set(response.error?.error || 'Unable to load authors.');
      },
    });
  }

  addBook() {
    this.books.push({ name: '', number: '', type: '' });
  }

  setPage(page: number) {
    this.page.set(page);
    this.load();
  }

  create() {
    this.error.set('');
    this.http.post<any>('/api/authors', { name: this.authorName, books: this.books }).subscribe({
      next: () => {
        this.authorName = '';
        this.books = [{ name: '', number: '', type: '' }];
        this.showCreate.set(false);
        this.load();
      },
      error: (response) => this.error.set(response.error?.error || 'Unable to create author.'),
    });
  }
}
