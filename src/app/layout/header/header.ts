import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, startWith } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

import { ThemeToggle } from '../theme-toggle/theme-toggle';
import { UserMenu } from '../user-menu/user-menu';
import { BreadcrumbComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-header',
  imports: [BreadcrumbComponent, ThemeToggle, UserMenu],
  template: `
    <header class="app-header">
      <div>
        <ui-breadcrumb>RentalDesk / {{ title() }}</ui-breadcrumb>
        <h1>{{ title() }}</h1>
        <p>{{ description() }}</p>
      </div>
      <div class="header-actions">
        <app-theme-toggle />
        <app-user-menu />
      </div>
    </header>
  `,
})
export class Header {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly navEnd = toSignal(this.router.events.pipe(filter((event) => event instanceof NavigationEnd), startWith(null)));
  protected readonly routeData = computed(() => {
    this.navEnd();
    let current = this.route;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return current.snapshot.data;
  });
  protected readonly title = computed(() => this.routeData()['title'] ?? 'RentalDesk');
  protected readonly description = computed(() => this.routeData()['description'] ?? 'Gestión de alquileres');
}
