import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthStore } from '../../core/auth/auth.store';
import { AppIcon } from '../../shared/ui/app-icon/app-icon';
import { ConfirmationDialogComponent, IconButtonComponent } from '../../shared/ui/primitives';

@Component({
  selector: 'app-user-menu',
  imports: [AppIcon, ConfirmationDialogComponent, IconButtonComponent],
  template: `
    <div class="user-menu">
      <div class="user-avatar" aria-hidden="true">{{ initials() }}</div>
      <div class="user-copy">
        <strong>{{ authStore.displayName() }}</strong>
        <span>{{ authStore.user()?.role }}</span>
      </div>
      <ui-icon-button label="Cerrar sesión" (click)="confirmOpen.set(true)">
        <app-icon name="logout" />
      </ui-icon-button>
    </div>

    <ui-confirmation-dialog
      [open]="confirmOpen()"
      title="Cerrar sesión"
      description="Vas a salir de RentalDesk en este dispositivo."
      (cancel)="confirmOpen.set(false)"
      (confirm)="logout()"
    />
  `,
})
export class UserMenu {
  protected readonly authStore = inject(AuthStore);
  protected readonly confirmOpen = signal(false);
  private readonly router = inject(Router);

  initials(): string {
    const user = this.authStore.user();
    const source = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : 'RD';
    return source
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  logout(): void {
    this.confirmOpen.set(false);
    this.authStore.logout().subscribe(() => void this.router.navigate(['/login']));
  }
}
