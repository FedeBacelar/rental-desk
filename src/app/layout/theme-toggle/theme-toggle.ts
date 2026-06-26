import { Component, inject } from '@angular/core';

import { ThemeService } from '../../core/theme/theme.service';
import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { IconButtonComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-theme-toggle',
  imports: [AppIcon, IconButtonComponent],
  template: `
    <ui-icon-button label="Cambiar tema" (click)="themeService.toggle()">
      <app-icon [name]="themeService.theme() === 'dark' ? 'sun' : 'moon'" />
    </ui-icon-button>
  `,
})
export class ThemeToggle {
  protected readonly themeService = inject(ThemeService);
}
