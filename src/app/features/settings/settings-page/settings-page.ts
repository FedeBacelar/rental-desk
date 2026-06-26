import { Component, inject } from '@angular/core';

import { AuthStore } from '../../../core/auth/auth.store';
import { appConfigValues } from '../../../core/config/app-config';
import { ThemeService } from '../../../core/theme/theme.service';
import { ThemeToggle } from '../../../layout/theme-toggle/theme-toggle';
import { BadgeComponent, CardComponent } from '../../../shared/ui/primitives';

@Component({
  selector: 'app-settings-page',
  imports: [BadgeComponent, CardComponent, ThemeToggle],
  template: `
    <div class="settings-grid">
      <ui-card class="settings-card compact-settings">
        <h2>Preferencia visual</h2>
        <p>Tema actual: <strong>{{ themeService.theme() === 'dark' ? 'Oscuro' : 'Claro' }}</strong></p>
        <app-theme-toggle />
      </ui-card>

      <ui-card class="settings-card">
        <h2>Usuario autenticado</h2>
        <dl class="details-list">
          <div><dt>Nombre</dt><dd>{{ authStore.displayName() }}</dd></div>
          <div><dt>Usuario</dt><dd>{{ authStore.user()?.username }}</dd></div>
          <div><dt>Email</dt><dd>{{ authStore.user()?.email }}</dd></div>
          <div><dt>Rol</dt><dd><ui-badge tone="info">{{ authStore.user()?.role }}</ui-badge></dd></div>
        </dl>
      </ui-card>

      <ui-card class="settings-card">
        <h2>Conexión</h2>
        <dl class="details-list">
          <div><dt>Servidor</dt><dd>{{ apiBaseUrl }}</dd></div>
          <div><dt>Estado</dt><dd>Conectado</dd></div>
        </dl>
      </ui-card>
    </div>
  `,
})
export class SettingsPage {
  protected readonly authStore = inject(AuthStore);
  protected readonly themeService = inject(ThemeService);
  protected readonly apiBaseUrl = appConfigValues.apiBaseUrl;
}
