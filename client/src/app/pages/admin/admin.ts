import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page-heading">
      <div><h1>Administration</h1><p>Manage users, authors, books, and book types.</p></div>
    </div>
    @if (error()) { <p class="error">{{ error() }}</p> }

    <div class="card" style="margin-bottom:24px;">
      <h2>Users</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Status</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr>
                <td>{{ user.name }}</td><td>{{ user.username || '-' }}</td><td>{{ user.email }}</td>
                <td>{{ user.blocked ? 'Blocked' : 'Active' }}</td>
                <td class="actions">
                  <button class="button" type="button" (click)="toggleUser(user)">
                    {{ user.blocked ? 'Unblock' : 'Block' }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid" style="grid-template-columns: repeat(auto-fit,minmax(320px,1fr));">
      <div class="card">
        <h2>Authors</h2>
        @for (author of authors(); track author.id) {
          <div style="display:flex; gap:8px; margin-bottom:8px;">
            <input [(ngModel)]="author.name" [name]="'author'+author.id">
            <button class="button" type="button" (click)="updateAuthor(author)">Update</button>
            <button class="button danger" type="button" (click)="deleteAuthor(author)">Delete</button>
          </div>
        }
      </div>

      <div class="card">
        <h2>Book types</h2>
        <form (ngSubmit)="addType()" style="display:flex; gap:8px; margin-bottom:16px;">
          <input [(ngModel)]="newType" name="newType" placeholder="New book type" required>
          <button class="button" type="submit">Add</button>
        </form>
        @for (type of bookTypes(); track type.id) {
          <div style="display:flex; gap:8px; margin-bottom:8px;">
            <input [(ngModel)]="type.name" [name]="'type'+type.id">
            <button class="button" type="button" (click)="updateType(type)">Update</button>
            <button class="button danger" type="button" (click)="deleteType(type)">Delete</button>
          </div>
        }
      </div>
    </div>

    <div class="card" style="margin-top:24px;">
      <h2>Books</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Number</th><th>Type</th><th>Author</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            @for (book of books(); track book.authorId + '-' + book.bookIndex) {
              <tr>
                <td><input [(ngModel)]="book.name" [name]="'bookName'+book.authorId+book.bookIndex"></td>
                <td><input type="number" [(ngModel)]="book.number" [name]="'bookNumber'+book.authorId+book.bookIndex" min="1"></td>
                <td>
                  <select [(ngModel)]="book.type" [name]="'bookType'+book.authorId+book.bookIndex">
                    <option value="">Book type</option>
                    @for (type of bookTypes(); track type.id) { <option [value]="type.name">{{ type.name }}</option> }
                  </select>
                </td>
                <td>{{ book.authorName }}</td>
                <td class="actions">
                  <button class="button" type="button" (click)="updateBook(book)">Update</button>
                  <button class="button danger" type="button" (click)="deleteBook(book)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminComponent {
  private http = inject(HttpClient);
  users = signal<any[]>([]);
  authors = signal<any[]>([]);
  bookTypes = signal<any[]>([]);
  books = signal<any[]>([]);
  error = signal('');
  newType = '';

  constructor() { this.load(); }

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
      }
    });
  }

  private postForm(url: string, body: Record<string, string> = {}) {
    const params = new URLSearchParams(body);
    return this.http.post(url, params.toString(), {
      headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }),
    });
  }

  toggleUser(user: any) {
    this.postForm(`/admin/users/${user.id}/${user.blocked ? 'unblock' : 'block'}`).subscribe(() => this.load());
  }
  addType() {
    this.postForm('/admin/book-types', { name: this.newType }).subscribe(() => { this.newType = ''; this.load(); });
  }
  updateType(type: any) {
    this.postForm(`/admin/book-types/${type.id}`, { name: type.name }).subscribe(() => this.load());
  }
  deleteType(type: any) {
    this.postForm(`/admin/book-types/${type.id}/delete`).subscribe(() => this.load());
  }
  updateAuthor(author: any) {
    this.postForm(`/admin/authors/${author.id}`, { name: author.name }).subscribe(() => this.load());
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
    this.postForm(`/admin/authors/${book.authorId}/books/${book.bookIndex}/delete`).subscribe(() => this.load());
  }
}
