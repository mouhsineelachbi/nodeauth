import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page-heading">
      <div><h1>Authors</h1><p>{{ authors().length }} authors</p></div>
      <button class="button" type="button" (click)="showCreate.set(!showCreate())">
        {{ showCreate() ? 'Close' : 'Add author' }}
      </button>
    </div>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (showCreate()) {
      <div class="card" style="margin-bottom:24px;">
        <h2>Add author</h2>
        <form (ngSubmit)="create()">
          <label class="form-field">Author name
            <input name="authorName" [(ngModel)]="authorName" required>
          </label>
          @for (book of books; track $index) {
            <div class="grid">
              <label class="form-field">Book name<input [(ngModel)]="book.name" [name]="'bookName'+$index"></label>
              <label class="form-field">Number<input type="number" [(ngModel)]="book.number" [name]="'bookNumber'+$index" min="1"></label>
              <label class="form-field">Type
                <select [(ngModel)]="book.type" [name]="'bookType'+$index">
                  <option value="">Book type</option>
                  @for (type of bookTypes(); track type) { <option [value]="type">{{ type }}</option> }
                </select>
              </label>
            </div>
          }
          <button class="button secondary" type="button" (click)="addBook()">Add book</button>
          <button class="button" type="submit" style="margin-left:8px;">Create author</button>
        </form>
      </div>
    }
    <div class="grid">
      @for (author of authors(); track author.id) {
        <article class="card">
          <h2>{{ author.name }}</h2>
          @for (book of author.books; track $index) {
            <p><strong>{{ book.name }}</strong> #{{ book.number }}</p>
          }
        </article>
      }
    </div>
  `,
})
export class AuthorsComponent {
  private http = inject(HttpClient);
  authors = signal<any[]>([]);
  bookTypes = signal<string[]>([]);
  showCreate = signal(false);
  error = signal('');
  authorName = '';
  books: any[] = [{ name: '', number: '', type: '' }];

  constructor() { this.load(); }

  load() {
    this.http.get<any>('/api/authors').subscribe({
      next: (data) => {
        this.authors.set(data.authors);
        this.bookTypes.set(data.bookTypes.length ? data.bookTypes : ['Fiction','Non-fiction','Biography','Fantasy','Science Fiction','Mystery','Romance','History','Poetry','Other']);
      },
      error: (response) => {
        if (response.status === 401) window.location.href = '/login';
        else this.error.set(response.error?.error || 'Unable to load authors.');
      }
    });
  }

  addBook() { this.books.push({ name: '', number: '', type: '' }); }

  create() {
    this.error.set('');
    this.http.post<any>('/api/authors', { name: this.authorName, books: this.books }).subscribe({
      next: () => {
        this.authorName = '';
        this.books = [{ name: '', number: '', type: '' }];
        this.showCreate.set(false);
        this.load();
      },
      error: (response) => this.error.set(response.error?.error || 'Unable to create author.')
    });
  }
}
