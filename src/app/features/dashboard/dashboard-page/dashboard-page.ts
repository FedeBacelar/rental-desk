import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { navItems } from '../../../core/navigation/nav-items';
import { PermissionService } from '../../../core/permissions/permission.service';
import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import { CardComponent } from '../../../shared/ui/primitives';

@Component({
  selector: 'app-dashboard-page',
  imports: [AppIcon, CardComponent, RouterLink],
  template: `
    <div class="home-page">
      <section class="home-hero">
        <div>
          <h2>Hola, ¿qué necesitás gestionar?</h2>
          <p>Accedé rápido a las tareas principales del local.</p>
        </div>
      </section>

      <section>
        <div class="section-title">
          <h2>Operación</h2>
        </div>
        <div class="primary-actions">
          @for (item of primaryLinks(); track item.path) {
            <a class="primary-action" [routerLink]="item.path">
              <app-icon [name]="item.icon" [size]="22" />
              <span>{{ item.label }}</span>
            </a>
          }
        </div>
      </section>

      <section class="home-columns">
        <ui-card>
          <h3>Atención</h3>
          <div class="compact-list">
            @for (item of customerLinks(); track item.path) {
              <a [routerLink]="item.path">
                <app-icon [name]="item.icon" />
                <span>{{ item.label }}</span>
              </a>
            }
          </div>
        </ui-card>

        <ui-card>
          <h3>Inventario</h3>
          <div class="compact-list">
            @for (item of inventoryLinks(); track item.path) {
              <a [routerLink]="item.path">
                <app-icon [name]="item.icon" />
                <span>{{ item.label }}</span>
              </a>
            }
          </div>
        </ui-card>

        <ui-card>
          <h3>Administración</h3>
          <div class="compact-list">
            @for (item of adminLinks(); track item.path) {
              <a [routerLink]="item.path">
                <app-icon [name]="item.icon" />
                <span>{{ item.label }}</span>
              </a>
            }
          </div>
        </ui-card>
      </section>
    </div>
  `,
})
export class DashboardPage {
  private readonly permissionService = inject(PermissionService);
  private readonly visibleItems = computed(() =>
    navItems.filter((item) => item.path !== '/app/dashboard' && this.permissionService.hasAnyPermission(item.requiredPermissions)),
  );

  protected readonly primaryLinks = computed(() =>
    this.visibleItems().filter((item) => ['/app/rentals/new', '/app/returns', '/app/overdue', '/app/rentals'].includes(item.path)),
  );
  protected readonly customerLinks = computed(() => this.visibleItems().filter((item) => ['/app/customers', '/app/rentals'].includes(item.path)));
  protected readonly inventoryLinks = computed(() =>
    this.visibleItems().filter((item) => ['/app/catalogs', '/app/inventory', '/app/copies'].includes(item.path)),
  );
  protected readonly adminLinks = computed(() =>
    this.visibleItems().filter((item) => ['/app/users', '/app/settings'].includes(item.path)),
  );
}
