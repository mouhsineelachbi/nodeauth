import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './admin.html',
})
export class AdminComponent {
  private http = inject(HttpClient);
  users = signal<any[]>([]);
  authors = signal<any[]>([]);
  bookTypes = signal<any[]>([]);
  books = signal<any[]>([]);
  error = signal('');
  newType = '';

  constructor() {
    this.load();
  }

  load() {
    this.http.get<any>('/api/admin').subscribe({
      next: (data) => {
        this.users.set(data.users);
        this.authors.set(data.authors);
        this.bookTypes.set(data.bookTypes);
        this.books.set(data.books);
      },
      error: (response) => {
        if (response.status === 401) window.location.href = '/login';
        else if (response.status === 403) window.location.href = '/authors';
        else this.error.set(response.error?.error || 'Unable to load administration data.');
      },
    });
  }

  private postForm(url: string, body: Record<string, string> = {}) {
    const params = new URLSearchParams(body);
    return this.http.post(url, params.toString(), {
      headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }),
    });
  }

  toggleUser(user: any) {
    this.postForm(`/admin/users/${user.id}/${user.blocked ? 'unblock' : 'block'}`).subscribe(() =>
      this.load(),
    );
  }
  addType() {
    this.postForm('/admin/book-types', { name: this.newType }).subscribe(() => {
      this.newType = '';
      this.load();
    });
  }
  updateType(type: any) {
    this.postForm(`/admin/book-types/${type.id}`, { name: type.name }).subscribe(() => this.load());
  }
  deleteType(type: any) {
    this.postForm(`/admin/book-types/${type.id}/delete`).subscribe(() => this.load());
  }
  updateAuthor(author: any) {
    this.postForm(`/admin/authors/${author.id}`, { name: author.name }).subscribe(() =>
      this.load(),
    );
  }
  deleteAuthor(author: any) {
    this.postForm(`/admin/authors/${author.id}/delete`).subscribe(() => this.load());
  }
  updateBook(book: any) {
    this.postForm(`/admin/authors/${book.authorId}/books/${book.bookIndex}`, {
      name: book.name,
      number: book.number,
      type: book.type || '',
      publicationDate: book.publicationDate || '',
      coverImageUrl: book.coverImageUrl || '',
    }).subscribe(() => this.load());
  }
  deleteBook(book: any) {
    this.postForm(`/admin/authors/${book.authorId}/books/${book.bookIndex}/delete`).subscribe(() =>
      this.load(),
    );
  }
}
