import { Injectable, signal } from '@angular/core';
import { safeStorage } from '../../../shared/storage/safe-storage';

const key = 'riskcarrier:shipper:session';
export const demoAccount = {
  name: 'Карэн Акопьян',
  initials: 'КА',
  email: 'owner@demo.ru',
  password: 'demo123',
};

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly signedIn = signal(safeStorage.get(key) === demoAccount.email);
  readonly user = this.signedIn.asReadonly();

  signIn(email: string, password: string) {
    if (email.trim().toLowerCase() !== demoAccount.email || password !== demoAccount.password) {
      return false;
    }
    safeStorage.set(key, demoAccount.email);
    this.signedIn.set(true);
    return true;
  }

  signOut() {
    safeStorage.remove(key);
    this.signedIn.set(false);
  }
}
