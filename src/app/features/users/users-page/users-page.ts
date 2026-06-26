import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { RoleCode } from '../../../core/models/auth.models';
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
import { UserResponse, UserStatusCode } from '../user.models';
import { UserService, mapUserError } from '../user.service';

@Component({
  selector: 'app-users-page',
  imports: [AppIcon, ButtonComponent, CardComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, ReactiveFormsModule, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="users-page">
      <ui-card class="inventory-toolbar-card">
        <div class="users-toolbar">
          <label class="search-field">
            Buscar usuario
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Nombre, usuario o email" />
            </span>
          </label>

          <button type="button" class="btn" (click)="openCreate()">
            <app-icon name="plus" />
            Nuevo usuario
          </button>
        </div>
      </ui-card>

      @if (error()) {
        <ui-error-state title="No se pudieron cargar los usuarios" [description]="error()" />
      } @else if (loading()) {
        <div class="customer-skeletons">
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
        </div>
      } @else if (!filteredUsers().length) {
        <ui-empty-state title="No hay usuarios para mostrar" description="No encontramos usuarios con esa búsqueda." />
      } @else {
        <div class="overdue-summary-grid">
          <ui-card>
            <span>Usuarios</span>
            <strong>{{ filteredUsers().length }}</strong>
          </ui-card>
          <ui-card>
            <span>Activos</span>
            <strong>{{ countByStatus('ACTIVE') }}</strong>
          </ui-card>
          <ui-card>
            <span>Administradores</span>
            <strong>{{ countByRole('ADMIN') }}</strong>
          </ui-card>
        </div>

        <ui-card class="rental-table-card">
          <div class="rental-table users-table">
            <div class="rental-row user-row rental-row-head">
              <span>Usuario</span>
              <span>Contacto</span>
              <span>Rol</span>
              <span>Estado</span>
              <span>Alta</span>
              <span></span>
            </div>
            @for (user of filteredUsers(); track user.id) {
              <div class="rental-row user-row">
                <span>
                  <strong>{{ user.first_name }} {{ user.last_name }}</strong>
                  <small>{{ user.username }}</small>
                </span>
                <span>{{ user.email }}</span>
                <span>{{ roleLabel(user.role_code) }}</span>
                <ui-status-badge [status]="statusBadge(user.status_code)" />
                <span>{{ formatDate(user.created_at) }}</span>
                <button type="button" class="secondary-row-action compact-action" (click)="openEdit(user)">
                  Editar
                </button>
              </div>
            }
          </div>
        </ui-card>
      }
    </div>

    <ui-modal [open]="createOpen()">
      <form class="user-form" [formGroup]="createForm" (ngSubmit)="createUser()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="users" /> Usuarios</span>
            <h2>Nuevo usuario</h2>
            <p>Creá una cuenta para operar RentalDesk.</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeCreate()">
            <app-icon name="close" />
          </button>
        </div>

        @if (createError()) {
          <p class="form-error">{{ createError() }}</p>
        }

        <section class="form-section">
          <h3><app-icon name="users" /> Datos personales</h3>
          <div class="form-grid">
            <label [class.invalid]="invalidCreate('first_name')">
              Nombre
              <input formControlName="first_name" />
              @if (invalidCreate('first_name')) { <small>Ingresá el nombre.</small> }
            </label>
            <label [class.invalid]="invalidCreate('last_name')">
              Apellido
              <input formControlName="last_name" />
              @if (invalidCreate('last_name')) { <small>Ingresá el apellido.</small> }
            </label>
          </div>
        </section>

        <section class="form-section">
          <h3><app-icon name="email" /> Acceso</h3>
          <div class="form-grid">
            <label [class.invalid]="invalidCreate('username')">
              Usuario
              <input formControlName="username" autocomplete="off" />
              @if (invalidCreate('username')) { <small>Mínimo 3 caracteres.</small> }
            </label>
            <label [class.invalid]="invalidCreate('email')">
              Email
              <input formControlName="email" type="email" autocomplete="off" />
              @if (invalidCreate('email')) { <small>Ingresá un email válido.</small> }
            </label>
            <label [class.invalid]="invalidCreate('password')">
              Contraseña
              <input formControlName="password" type="password" autocomplete="new-password" />
              @if (invalidCreate('password')) { <small>Mínimo 8 caracteres.</small> }
            </label>
            <label>
              Rol
              <select formControlName="role_code">
                @for (role of roleOptions; track role.value) {
                  <option [value]="role.value">{{ role.label }}</option>
                }
              </select>
            </label>
          </div>
        </section>

        <div class="dialog-actions sticky-actions">
          <button type="button" class="btn secondary" (click)="closeCreate()">Cancelar</button>
          <ui-button type="submit" [loading]="creating()" [disabled]="createForm.invalid">Crear usuario</ui-button>
        </div>
      </form>
    </ui-modal>

    <ui-modal [open]="editOpen()">
      <form class="user-form" [formGroup]="editForm" (ngSubmit)="saveEdit()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="users" /> Usuario</span>
            <h2>{{ selectedUser()?.first_name }} {{ selectedUser()?.last_name }}</h2>
            <p>{{ selectedUser()?.username }} · {{ selectedUser()?.email }}</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeEdit()">
            <app-icon name="close" />
          </button>
        </div>

        @if (editError()) {
          <p class="form-error">{{ editError() }}</p>
        }

        <section class="form-section">
          <h3><app-icon name="denied" /> Acceso</h3>
          <div class="form-grid">
            <label>
              Rol
              <select formControlName="role_code">
                @for (role of roleOptions; track role.value) {
                  <option [value]="role.value">{{ role.label }}</option>
                }
              </select>
            </label>
            <label>
              Estado
              <select formControlName="status_code">
                @for (status of statusOptions; track status.value) {
                  <option [value]="status.value">{{ status.label }}</option>
                }
              </select>
            </label>
          </div>
        </section>

        <div class="dialog-actions sticky-actions">
          <button type="button" class="btn secondary" (click)="closeEdit()">Cancelar</button>
          <ui-button type="submit" [loading]="savingEdit()" [disabled]="editForm.invalid || !hasEditChanges()">Guardar cambios</ui-button>
        </div>
      </form>
    </ui-modal>
  `,
})
export class UsersPage {
  private readonly userService = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly users = signal<UserResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly createOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly createError = signal('');
  protected readonly editOpen = signal(false);
  protected readonly savingEdit = signal(false);
  protected readonly editError = signal('');
  protected readonly selectedUser = signal<UserResponse | null>(null);
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly roleOptions: { value: RoleCode; label: string }[] = [
    { value: 'ADMIN', label: 'Administrador' },
    { value: 'OPERATOR', label: 'Operador' },
    { value: 'READ_ONLY', label: 'Solo lectura' },
  ];
  protected readonly statusOptions: { value: UserStatusCode; label: string }[] = [
    { value: 'ACTIVE', label: 'Activo' },
    { value: 'INACTIVE', label: 'Inactivo' },
    { value: 'BLOCKED', label: 'Bloqueado' },
  ];
  protected readonly createForm = this.fb.nonNullable.group({
    first_name: ['', [Validators.required, Validators.maxLength(100)]],
    last_name: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role_code: this.fb.nonNullable.control<RoleCode>('OPERATOR', [Validators.required]),
  });
  protected readonly editForm = this.fb.nonNullable.group({
    role_code: this.fb.nonNullable.control<RoleCode>('OPERATOR', [Validators.required]),
    status_code: this.fb.nonNullable.control<UserStatusCode>('ACTIVE', [Validators.required]),
  });
  protected readonly filteredUsers = computed(() => {
    const query = this.query().toLowerCase();
    return this.users()
      .filter((user) => {
        const haystack = `${user.first_name} ${user.last_name} ${user.username} ${user.email} ${user.role_code}`.toLowerCase();
        return !query || haystack.includes(query);
      })
      .sort((a, b) => a.first_name.localeCompare(b.first_name));
  });

  constructor() {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.query.set(value.trim()));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.userService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users.set(users);
          this.loading.set(false);
        },
        error: (error) => {
          this.error.set(mapUserError(error));
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    this.createError.set('');
    this.createForm.reset({
      first_name: '',
      last_name: '',
      username: '',
      email: '',
      password: '',
      role_code: 'OPERATOR',
    });
    this.createOpen.set(true);
  }

  closeCreate(): void {
    if (this.creating()) {
      return;
    }
    this.createOpen.set(false);
    this.createError.set('');
  }

  createUser(): void {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid || this.creating()) {
      return;
    }

    const value = this.createForm.getRawValue();
    this.creating.set(true);
    this.createError.set('');

    this.userService
      .create({
        first_name: value.first_name.trim(),
        last_name: value.last_name.trim(),
        username: value.username.trim(),
        email: value.email.trim(),
        password: value.password,
        role_code: value.role_code,
      })
      .pipe(finalize(() => this.creating.set(false)))
      .subscribe({
        next: (user) => {
          this.users.update((users) => [...users, user]);
          this.closeCreate();
        },
        error: (error) => this.createError.set(mapUserError(error)),
      });
  }

  openEdit(user: UserResponse): void {
    this.selectedUser.set(user);
    this.editError.set('');
    this.editForm.reset({
      role_code: user.role_code,
      status_code: user.status_code,
    });
    this.editOpen.set(true);
  }

  closeEdit(): void {
    if (this.savingEdit()) {
      return;
    }
    this.editOpen.set(false);
    this.editError.set('');
    this.selectedUser.set(null);
  }

  saveEdit(): void {
    const user = this.selectedUser();
    if (!user || this.editForm.invalid || !this.hasEditChanges()) {
      return;
    }

    const value = this.editForm.getRawValue();
    this.savingEdit.set(true);
    this.editError.set('');

    if (value.role_code !== user.role_code) {
      this.userService
        .updateRole(user.id, { role_code: value.role_code })
        .subscribe({
          next: (updated) => this.saveStatusIfNeeded(updated, value.status_code),
          error: (error) => {
            this.editError.set(mapUserError(error));
            this.savingEdit.set(false);
          },
        });
      return;
    }

    this.saveStatusIfNeeded(user, value.status_code);
  }

  hasEditChanges(): boolean {
    const user = this.selectedUser();
    if (!user) {
      return false;
    }
    const value = this.editForm.getRawValue();
    return value.role_code !== user.role_code || value.status_code !== user.status_code;
  }

  countByStatus(status: UserStatusCode): number {
    return this.filteredUsers().filter((user) => user.status_code === status).length;
  }

  countByRole(role: RoleCode): number {
    return this.filteredUsers().filter((user) => user.role_code === role).length;
  }

  statusBadge(status: UserStatusCode): string {
    const map: Record<UserStatusCode, string> = {
      ACTIVE: 'active',
      INACTIVE: 'inactive',
      BLOCKED: 'blocked',
    };
    return map[status];
  }

  roleLabel(role: RoleCode): string {
    return this.roleOptions.find((option) => option.value === role)?.label ?? role;
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-AR').format(new Date(value));
  }

  invalidCreate(controlName: keyof typeof this.createForm.controls): boolean {
    const control = this.createForm.controls[controlName];
    return control.invalid && control.touched;
  }

  private saveStatusIfNeeded(user: UserResponse, statusCode: UserStatusCode): void {
    if (statusCode === user.status_code) {
      this.replaceUser(user);
      this.savingEdit.set(false);
      this.closeEdit();
      return;
    }

    this.savingEdit.set(true);
    this.userService
      .updateStatus(user.id, { status_code: statusCode })
      .pipe(finalize(() => this.savingEdit.set(false)))
      .subscribe({
        next: (updated) => {
          this.replaceUser(updated);
          this.closeEdit();
        },
        error: (error) => this.editError.set(mapUserError(error)),
      });
  }

  private replaceUser(updated: UserResponse): void {
    this.users.update((users) => users.map((user) => (user.id === updated.id ? updated : user)));
    this.selectedUser.set(updated);
  }
}
