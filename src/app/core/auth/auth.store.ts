import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';

import { AuthService } from './auth.service';
import { AuthStatus, AuthenticatedUser, LoginRequest, PermissionCode } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly authService = inject(AuthService);
  private readonly userSignal = signal<AuthenticatedUser | null>(null);
  private readonly statusSignal = signal<AuthStatus>('checking');
  private readonly bootstrappingSignal = signal(false);
  private bootstrapRequest: Observable<boolean> | null = null;

  readonly user = this.userSignal.asReadonly();
  readonly status = this.statusSignal.asReadonly();
  readonly isBootstrapping = this.bootstrappingSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.statusSignal() === 'authenticated' && !!this.userSignal());

  readonly displayName = computed(() => {
    const user = this.userSignal();
    if (!user) {
      return '';
    }

    const fullName = `${user.first_name} ${user.last_name}`.trim();
    return fullName || user.username;
  });

  bootstrap(): Observable<boolean> {
    if (this.isAuthenticated()) {
      return of(true);
    }

    if (this.bootstrapRequest) {
      return this.bootstrapRequest;
    }

    this.bootstrappingSignal.set(true);
    this.statusSignal.set('checking');

    this.bootstrapRequest = this.authService.refresh().pipe(
      tap((user) => this.setUser(user)),
      map(() => true),
      catchError(() => {
        this.clear();
        return of(false);
      }),
      finalize(() => {
        this.bootstrappingSignal.set(false);
        this.bootstrapRequest = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    return this.bootstrapRequest;
  }

  login(payload: LoginRequest): Observable<AuthenticatedUser> {
    return this.authService.login(payload).pipe(tap((user) => this.setUser(user)));
  }

  logout(): Observable<void> {
    return this.authService.logout().pipe(
      catchError(() => of(undefined)),
      tap(() => this.clear()),
    );
  }

  setUser(user: AuthenticatedUser): void {
    this.userSignal.set(user);
    this.statusSignal.set('authenticated');
  }

  clear(): void {
    this.userSignal.set(null);
    this.statusSignal.set('anonymous');
  }

  hasPermission(permission: PermissionCode): boolean {
    return this.userSignal()?.permissions.includes(permission) ?? false;
  }

  hasAnyPermission(permissions: PermissionCode[]): boolean {
    return permissions.length === 0 || permissions.some((permission) => this.hasPermission(permission));
  }

  hasAllPermissions(permissions: PermissionCode[]): boolean {
    return permissions.length === 0 || permissions.every((permission) => this.hasPermission(permission));
  }
}
