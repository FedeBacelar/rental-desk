import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { AuthStore } from '../auth/auth.store';
import { appConfigValues } from '../config/app-config';

let refreshing = false;

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const isAbsolute = /^https?:\/\//i.test(request.url);
  const url = isAbsolute ? request.url : `${appConfigValues.apiBaseUrl}${request.url}`;
  const apiRequest = request.clone({ url, withCredentials: true });
  const isAuthRequest = apiRequest.url.includes('/auth/login') || apiRequest.url.includes('/auth/refresh');

  return next(apiRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthRequest || refreshing) {
        return throwError(() => error);
      }

      refreshing = true;

      return authService.refresh().pipe(
        switchMap((user) => {
          refreshing = false;
          authStore.setUser(user);
          return next(apiRequest);
        }),
        catchError((refreshError) => {
          refreshing = false;
          authStore.clear();
          void router.navigate(['/login'], { queryParams: { expired: '1' } });
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
