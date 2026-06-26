import { Injectable, inject } from '@angular/core';

import { AuthStore } from '../auth/auth.store';
import { PermissionCode } from '../models/auth.models';
import { AppRouteData } from '../models/route-data.model';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly authStore = inject(AuthStore);

  hasPermission(permission: PermissionCode): boolean {
    return this.authStore.hasPermission(permission);
  }

  hasAnyPermission(permissions: PermissionCode[]): boolean {
    return this.authStore.hasAnyPermission(permissions);
  }

  canAccessRoute(routeData: Partial<AppRouteData>): boolean {
    return this.authStore.hasAllPermissions(routeData.requiredPermissions ?? []);
  }
}
