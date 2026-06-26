import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthStore } from '../auth/auth.store';

export const guestGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return router.createUrlTree(['/app/dashboard']);
  }

  return authStore.bootstrap().pipe(map((ok) => (ok ? router.createUrlTree(['/app/dashboard']) : true)));
};
