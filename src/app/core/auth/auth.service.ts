import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { AuthenticatedUser, AuthResponse, LoginRequest } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(payload: LoginRequest): Observable<AuthenticatedUser> {
    return this.http.post<AuthResponse>('/auth/login', payload).pipe(map(normalizeAuthResponse));
  }

  refresh(): Observable<AuthenticatedUser> {
    return this.http.post<AuthResponse>('/auth/refresh', {}).pipe(map(normalizeAuthResponse));
  }

  logout(): Observable<void> {
    return this.http.post<void>('/auth/logout', {});
  }
}

function normalizeAuthResponse(response: AuthResponse): AuthenticatedUser {
  return 'user' in response ? response.user : response;
}
