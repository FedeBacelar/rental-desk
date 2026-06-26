import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { PermissionService } from '../permissions/permission.service';
import { permissionGuard } from './permission.guard';

describe('permissionGuard', () => {
  it('allows routes when permissions match', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PermissionService, useValue: { canAccessRoute: () => true } }],
    });

    expect(TestBed.runInInjectionContext(() => permissionGuard({ data: {} } as never, {} as never))).toBe(true);
  });

  it('redirects to access denied without permissions', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PermissionService, useValue: { canAccessRoute: () => false } }],
    });

    const router = TestBed.inject(Router);
    const tree = TestBed.runInInjectionContext(() => permissionGuard({ data: {} } as never, {} as never));

    expect(router.serializeUrl(tree as never)).toBe('/app/access-denied');
  });
});
