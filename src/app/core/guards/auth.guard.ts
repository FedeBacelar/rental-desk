import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthStore } from '../auth/auth.store';

export const authGuard: CanActivateFn = (_route, state) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return true;
  }

  return authStore.bootstrap().pipe(
    map((ok) =>
      ok
        ? true
        : router.createUrlTree(['/login'], state.url ? { queryParams: { returnUrl: state.url } } : undefined),
    ),
  );
};
