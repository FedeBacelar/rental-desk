import { TestBed } from '@angular/core/testing';

import { AuthStore } from '../auth/auth.store';
import { PermissionService } from './permission.service';

describe('PermissionService', () => {
  it('allows routes without permissions', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { hasPermission: () => false, hasAnyPermission: () => true, hasAllPermissions: () => true } }],
    });

    expect(TestBed.inject(PermissionService).canAccessRoute({ requiredPermissions: [] })).toBe(true);
  });

  it('delegates permission checks to the auth store', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { hasPermission: (permission: string) => permission === 'rentals:read', hasAnyPermission: () => true, hasAllPermissions: () => true } }],
    });

    expect(TestBed.inject(PermissionService).hasPermission('rentals:read')).toBe(true);
  });
});
