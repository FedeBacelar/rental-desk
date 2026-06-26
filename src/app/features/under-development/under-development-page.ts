import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AppRouteData } from '../../core/models/route-data.model';
import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { CardComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-under-development-page',
  imports: [AppIcon, CardComponent, RouterLink],
  template: `
    <ui-card class="module-unavailable-card">
      <div class="center-state module-unavailable">
        <div class="development-icon"><app-icon name="alert" [size]="28" /></div>
        <h2>{{ data().title }}</h2>
        <p>{{ data().description }}</p>
        <p class="muted-copy">Esta sección todavía no está disponible para operar.</p>
        <a routerLink="/app/dashboard" class="inline-action">Volver al inicio</a>
      </div>
    </ui-card>
  `,
})
export class UnderDevelopmentPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly data = computed(() => this.route.snapshot.data as AppRouteData);
}
