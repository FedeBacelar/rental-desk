import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { CardComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-error-page',
  imports: [AppIcon, CardComponent, RouterLink],
  template: `
    <ui-card>
      <div class="center-state">
        <app-icon name="alert" [size]="42" />
        <h2>No pudimos encontrar esa pantalla</h2>
        <p>La ruta solicitada no existe o todavía no está disponible.</p>
        <a routerLink="/app/dashboard" class="inline-action">Volver al dashboard</a>
      </div>
    </ui-card>
  `,
})
export class ErrorPage {}
