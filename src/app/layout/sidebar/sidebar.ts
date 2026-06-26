import { NgClass } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { navItems } from '../../core/navigation/nav-items';
import { PermissionService } from '../../core/permissions/permission.service';
import { ThemeService } from '../../core/theme/theme.service';
import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { IconButtonComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-sidebar',
  imports: [AppIcon, IconButtonComponent, NgClass, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar" [ngClass]="{ collapsed: collapsed() }">
      <div class="brand-row">
        <a routerLink="/app/dashboard" class="brand-link" aria-label="Inicio">
          @if (collapsed()) {
            <span class="brand-mark">RD</span>
          } @else {
            <img [src]="themeService.logoPath()" alt="RentalDesk" />
          }
        </a>
        <ui-icon-button [label]="collapsed() ? 'Expandir menú' : 'Colapsar menú'" (click)="toggle.emit()">
          <app-icon [name]="collapsed() ? 'expand' : 'collapse'" />
        </ui-icon-button>
      </div>

      <nav class="sidebar-nav" aria-label="Principal">
        @for (item of visibleItems(); track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            [title]="collapsed() ? item.label : ''"
          >
            <app-icon [name]="item.icon" />
            @if (!collapsed()) {
              <span>{{ item.label }}</span>
            }
          </a>
        }
      </nav>
    </aside>
  `,
})
export class Sidebar {
  readonly collapsed = input(false);
  readonly toggle = output<void>();
  protected readonly themeService = inject(ThemeService);
  private readonly permissionService = inject(PermissionService);
  protected readonly visibleItems = computed(() =>
    navItems.filter((item) => this.permissionService.hasAnyPermission(item.requiredPermissions)),
  );
}
