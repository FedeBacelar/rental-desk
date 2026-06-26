import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AuthenticatedUser } from '../models/auth.models';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

const user: AuthenticatedUser = {
  id: 1,
  username: 'operator',
  email: 'operator@rentaldesk.local',
  first_name: 'Operador',
  last_name: 'Principal',
  role: 'OPERATOR',
  permissions: ['rentals:read', 'customers:read'],
};

describe('AuthStore', () => {
  it('stores authenticated user in memory after login', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { login: () => of(user) } }],
    });

    const store = TestBed.inject(AuthStore);
    store.login({ username: 'operator', password: 'secret' }).subscribe();

    expect(store.isAuthenticated()).toBe(true);
    expect(store.user()?.username).toBe('operator');
    expect(store.hasPermission('customers:read')).toBe(true);
  });

  it('clears user when refresh fails', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { refresh: () => throwError(() => new Error('expired')) } }],
    });

    const store = TestBed.inject(AuthStore);
    store.bootstrap().subscribe((ok) => expect(ok).toBe(false));

    expect(store.status()).toBe('anonymous');
    expect(store.user()).toBeNull();
  });
});
