import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export const demoCredentials = { email: 'owner@demo.ru', password: 'demo123' };

type Account = { name: string; initials: string; email: string };

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly account = signal<Account | null>(null);
  readonly user = this.account.asReadonly();

  async restore() {
    try {
      this.account.set(await firstValueFrom(this.http.get<Account>('/api/session')));
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) throw error;
      this.account.set(null);
    }
    return this.user();
  }

  async signIn(email: string, password: string) {
    const user = await firstValueFrom(this.http.post<Account>('/api/session', { email, password }));
    this.account.set(user);
  }

  async signOut() {
    await firstValueFrom(this.http.delete<void>('/api/session'));
    this.account.set(null);
  }
}
