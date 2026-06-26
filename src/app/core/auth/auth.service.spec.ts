import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthenticatedUser } from '../models/auth.models';
import { AuthService } from './auth.service';

const user: AuthenticatedUser = {
  id: 1,
  username: 'admin',
  email: 'admin@rentaldesk.local',
  first_name: 'Admin',
  last_name: 'Rental',
  role: 'ADMIN',
  permissions: ['rentals:read'],
};

describe('AuthService', () => {
  let http: HttpTestingController;
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(AuthService);
  });

  afterEach(() => http.verify());

  it('logs in with username and password', () => {
    service.login({ username: 'admin', password: 'secret' }).subscribe((response) => expect(response.username).toBe('admin'));

    const request = http.expectOne('/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'admin', password: 'secret' });
    request.flush({ user });
  });

  it('refreshes the current session', () => {
    service.refresh().subscribe((response) => expect(response.id).toBe(1));

    const request = http.expectOne('/auth/refresh');
    expect(request.request.method).toBe('POST');
    request.flush(user);
  });

  it('logs out', () => {
    service.logout().subscribe((response) => expect(response).toBeNull());

    const request = http.expectOne('/auth/logout');
    expect(request.request.method).toBe('POST');
    request.flush(null);
  });
});
