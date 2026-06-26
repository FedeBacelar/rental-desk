import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthStore } from '../../../core/auth/auth.store';
import { mapLoginError } from '../../../core/errors/error-mapper';
import { ThemeService } from '../../../core/theme/theme.service';
import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import { ButtonComponent } from '../../../shared/ui/primitives';

@Component({
  selector: 'app-login-page',
  imports: [AppIcon, ButtonComponent, ReactiveFormsModule],
  template: `
    <main class="login-screen">
      <section class="login-panel">
        <div class="login-brand">
          <div class="login-logo-box">
            <img [src]="themeService.logoPath()" alt="RentalDesk" />
          </div>
          <div>
            <h1>RentalDesk</h1>
            <p>Gestión de alquileres de películas y videojuegos</p>
          </div>
        </div>

        @if (sessionMessage()) {
          <p class="form-notice">{{ sessionMessage() }}</p>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="login-form">
          <label>
            Usuario
            <input formControlName="username" autocomplete="username" />
          </label>

          <label>
            Contraseña
            <span class="password-row">
              <input [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" />
              <button
                type="button"
                class="password-toggle"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                (click)="showPassword.update((value) => !value)"
              >
                <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" />
              </button>
            </span>
          </label>

          @if (error()) {
            <p class="form-error">{{ error() }}</p>
          }

          <ui-button type="submit" [loading]="loading()" [disabled]="form.invalid">Ingresar</ui-button>
        </form>
      </section>
    </main>
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly themeService = inject(ThemeService);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly sessionMessage = computed(() =>
    this.route.snapshot.queryParamMap.get('expired') === '1' ? 'Tu sesión expiró. Volvé a iniciar sesión.' : '',
  );

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.authStore.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(this.safeReturnUrl()),
      error: (error) => {
        this.error.set(mapLoginError(error));
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }

  private safeReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    return returnUrl?.startsWith('/app') ? returnUrl : '/app/dashboard';
  }
}
