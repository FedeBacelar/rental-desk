import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { PermissionService } from '../permissions/permission.service';

export const permissionGuard: CanActivateFn = (route) => {
  const permissionService = inject(PermissionService);
  const router = inject(Router);

  return permissionService.canAccessRoute(route.data) ? true : router.createUrlTree(['/app/access-denied']);
};
