import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/session').flush({ authenticated: false, user: null, isAdmin: false });

    expect(app).toBeTruthy();
  });

  it('should render the application brand', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/session').flush({ authenticated: false, user: null, isAdmin: false });
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand')?.textContent).toContain('MYLIBRARY');
  });

  it('should toggle and persist theme mode', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/session').flush({ authenticated: false, user: null, isAdmin: false });
    await fixture.whenStable();

    const initialTheme = document.documentElement.dataset['theme'];
    fixture.componentInstance['toggleTheme']();
    await fixture.whenStable();

    const nextTheme = initialTheme === 'dark' ? 'light' : 'dark';
    if (document.documentElement.dataset['theme'] !== nextTheme) {
      throw new Error('Theme mode was not applied');
    }
    if (localStorage.getItem('theme') !== nextTheme) {
      throw new Error('Theme mode was not persisted');
    }
  });
});
