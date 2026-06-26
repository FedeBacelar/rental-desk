import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize, startWith, switchMap, tap } from 'rxjs';

import { PermissionService } from '../../../core/permissions/permission.service';
import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import {
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  ModalComponent,
  SkeletonComponent,
  StatusBadgeComponent,
} from '../../../shared/ui/primitives';
import { Customer } from '../customer.models';
import { CustomerService, mapCustomerError } from '../customer.service';

@Component({
  selector: 'app-customers-page',
  imports: [
    AppIcon,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ModalComponent,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="customers-page">
      <ui-card class="customer-toolbar-card">
        <div class="customer-toolbar">
          <label class="search-field">
            Buscar cliente
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Nombre, documento o email" />
            </span>
          </label>

          @if (canManageCustomers()) {
            <ui-button (click)="openCreate()">Nuevo cliente</ui-button>
          }
        </div>
      </ui-card>

      @if (notice()) {
        <p class="form-notice">{{ notice() }}</p>
      }

      @if (error()) {
        <ui-error-state title="No se pudieron cargar los clientes" [description]="error()" />
      } @else if (loading()) {
        <div class="customer-skeletons">
          <ui-skeleton height="4.25rem" />
          <ui-skeleton height="4.25rem" />
          <ui-skeleton height="4.25rem" />
        </div>
      } @else if (!customers().length) {
        <ui-empty-state
          title="No hay clientes para mostrar"
          [description]="searchTerm() ? 'Probá con otra búsqueda.' : 'Todavía no hay clientes activos registrados.'"
        />
      } @else {
        <ui-card class="customer-table-card">
          <div class="customer-table" role="table" aria-label="Clientes">
            <div class="customer-row customer-row-head" role="row">
              <span>Cliente</span>
              <span>Documento</span>
              <span>Contacto</span>
              <span>Estado</span>
            </div>
            @for (customer of customers(); track customer.id) {
              <div class="customer-row" role="row">
                <div>
                  <strong>{{ customer.full_name || customer.first_name + ' ' + customer.last_name }}</strong>
                  <small>{{ customer.address || 'Sin dirección cargada' }}</small>
                </div>
                <span>{{ customer.document_number }}</span>
                <div>
                  <span>{{ customer.email || 'Sin email' }}</span>
                  <small>{{ customer.phone || 'Sin teléfono' }}</small>
                </div>
                <ui-status-badge [status]="customer.status_code === 'ACTIVE' ? 'active' : 'pending'" />
              </div>
            }
          </div>
        </ui-card>
      }
    </div>

    <ui-modal [open]="createOpen()">
      <form class="customer-form" [formGroup]="createForm" (ngSubmit)="createCustomer()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="customers" /> Cliente</span>
            <h2>Nuevo cliente</h2>
            <p>Registrá los datos básicos para operar alquileres.</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeCreate()">
            <app-icon name="close" />
          </button>
        </div>

        <div class="form-grid">
          <label [class.invalid]="showFieldError('first_name')">
            <span>Nombre <em>obligatorio</em></span>
            <div class="input-with-icon">
              <app-icon name="users" />
              <input formControlName="first_name" autocomplete="given-name" />
            </div>
            @if (showFieldError('first_name')) {
              <small>{{ fieldError('first_name') }}</small>
            }
          </label>
          <label [class.invalid]="showFieldError('last_name')">
            <span>Apellido <em>obligatorio</em></span>
            <div class="input-with-icon">
              <app-icon name="users" />
              <input formControlName="last_name" autocomplete="family-name" />
            </div>
            @if (showFieldError('last_name')) {
              <small>{{ fieldError('last_name') }}</small>
            }
          </label>
          <label [class.invalid]="showFieldError('document_number')">
            <span>Documento <em>obligatorio</em></span>
            <div class="input-with-icon">
              <app-icon name="document" />
              <input formControlName="document_number" inputmode="numeric" autocomplete="off" />
            </div>
            @if (showFieldError('document_number')) {
              <small>{{ fieldError('document_number') }}</small>
            }
          </label>
          <label [class.invalid]="showFieldError('email')">
            Email
            <div class="input-with-icon">
              <app-icon name="email" />
              <input formControlName="email" type="email" autocomplete="email" />
            </div>
            @if (showFieldError('email')) {
              <small>{{ fieldError('email') }}</small>
            }
          </label>
          <label [class.invalid]="showFieldError('phone')">
            Teléfono
            <div class="input-with-icon">
              <app-icon name="phone" />
              <input formControlName="phone" inputmode="tel" autocomplete="tel" />
            </div>
            @if (showFieldError('phone')) {
              <small>{{ fieldError('phone') }}</small>
            }
          </label>
          <label>
            Dirección
            <div class="input-with-icon">
              <app-icon name="address" />
              <input formControlName="address" autocomplete="street-address" />
            </div>
          </label>
        </div>

        @if (createError()) {
          <p class="form-error">{{ createError() }}</p>
        }

        <div class="dialog-actions form-actions">
          <ui-button variant="secondary" (click)="closeCreate()">Cancelar</ui-button>
          <ui-button type="submit" [loading]="creating()" [disabled]="createForm.invalid">Guardar cliente</ui-button>
        </div>
      </form>
    </ui-modal>
  `,
})
export class CustomersPage {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly permissionService = inject(PermissionService);

  protected readonly customers = signal<Customer[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly createOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly createError = signal('');
  protected readonly canManageCustomers = computed(() => this.permissionService.hasPermission('customers:manage'));

  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly searchTerm = signal('');
  protected readonly createForm = this.fb.nonNullable.group({
    first_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    last_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    document_number: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(20), Validators.pattern(/^[0-9A-Za-z.-]+$/)]],
    email: ['', [Validators.email, Validators.maxLength(150)]],
    phone: ['', [Validators.minLength(6), Validators.maxLength(40), Validators.pattern(/^[0-9+() -]+$/)]],
    address: ['', [Validators.maxLength(180)]],
  });

  constructor() {
    this.searchControl.valueChanges
      .pipe(
        startWith(''),
        debounceTime(250),
        distinctUntilChanged(),
        tap((value) => {
          this.searchTerm.set(value.trim());
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap((value) => {
          const query = value.trim();
          return query ? this.customerService.search(query) : this.customerService.listActive();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (customers) => {
          this.customers.set(customers);
          this.loading.set(false);
        },
        error: (error) => {
          this.error.set(mapCustomerError(error));
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    this.createError.set('');
    this.createOpen.set(true);
  }

  closeCreate(): void {
    if (this.creating()) {
      return;
    }

    this.createOpen.set(false);
    this.createForm.reset();
  }

  createCustomer(): void {
    if (this.createForm.invalid || this.creating()) {
      this.createForm.markAllAsTouched();
      return;
    }

    const raw = this.createForm.getRawValue();
    this.creating.set(true);
    this.createError.set('');

    this.customerService
      .create({
        first_name: raw.first_name.trim(),
        last_name: raw.last_name.trim(),
        document_number: raw.document_number.trim(),
        email: optional(raw.email),
        phone: optional(raw.phone),
        address: optional(raw.address),
      })
      .pipe(finalize(() => this.creating.set(false)))
      .subscribe({
        next: (customer) => {
          this.customers.update((customers) => [customer, ...customers.filter((item) => item.id !== customer.id)]);
          this.notice.set('Cliente guardado.');
          this.createOpen.set(false);
          this.createForm.reset();
        },
        error: (error) => this.createError.set(mapCustomerError(error)),
      });
  }

  showFieldError(controlName: string): boolean {
    const control = this.createForm.get(controlName);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  fieldError(controlName: string): string {
    const control = this.createForm.get(controlName);
    if (!control) {
      return '';
    }

    return getFieldError(control);
  }
}

function optional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function getFieldError(control: AbstractControl): string {
  if (control.hasError('required')) {
    return 'Este campo es obligatorio.';
  }

  if (control.hasError('email')) {
    return 'Ingresá un email válido.';
  }

  if (control.hasError('minlength')) {
    return `Mínimo ${control.getError('minlength').requiredLength} caracteres.`;
  }

  if (control.hasError('maxlength')) {
    return `Máximo ${control.getError('maxlength').requiredLength} caracteres.`;
  }

  if (control.hasError('pattern')) {
    return 'El formato no es válido.';
  }

  return 'Revisá este campo.';
}
