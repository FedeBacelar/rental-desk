import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { navItems } from '../../core/navigation/nav-items';
import { PermissionService } from '../../core/permissions/permission.service';
import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { DrawerComponent, IconButtonComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-mobile-nav',
  imports: [AppIcon, DrawerComponent, IconButtonComponent, RouterLink],
  template: `
    <div class="mobile-bar">
      <strong>RentalDesk</strong>
      <ui-icon-button label="Abrir navegación" (click)="open.set(true)">
        <app-icon name="menu" />
      </ui-icon-button>
    </div>
    <ui-drawer [open]="open()">
      <div class="drawer-head">
        <strong>Navegación</strong>
        <ui-icon-button label="Cerrar navegación" (click)="open.set(false)">
          <app-icon name="close" />
        </ui-icon-button>
      </div>
      @for (item of visibleItems(); track item.path) {
        <a [routerLink]="item.path" (click)="open.set(false)">
          <app-icon [name]="item.icon" />
          <span>{{ item.label }}</span>
        </a>
      }
    </ui-drawer>
  `,
})
export class MobileNav {
  protected readonly open = signal(false);
  private readonly permissionService = inject(PermissionService);
  protected readonly visibleItems = computed(() =>
    navItems.filter((item) => this.permissionService.hasAnyPermission(item.requiredPermissions)),
  );
}
