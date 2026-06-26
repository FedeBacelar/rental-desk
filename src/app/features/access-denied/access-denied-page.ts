import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { CardComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-access-denied-page',
  imports: [AppIcon, CardComponent, RouterLink],
  template: `
    <ui-card class="module-unavailable-card">
      <div class="center-state module-unavailable">
        <div class="development-icon denied-icon"><app-icon name="denied" [size]="28" /></div>
        <h2>Acceso denegado</h2>
        <p>No tenés permisos para acceder a esta sección.</p>
        <a routerLink="/app/dashboard" class="inline-action">Volver al inicio</a>
      </div>
    </ui-card>
  `,
})
export class AccessDeniedPage {}
