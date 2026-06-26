import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import {
  CardComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  ModalComponent,
  SkeletonComponent,
  StatusBadgeComponent,
} from '../../../shared/ui/primitives';
import { RentalDetail, RentalResponse, ReturnCopyStatusCode } from '../../rentals/rental.models';
import { RentalService, mapRentalError } from '../../rentals/rental.service';

@Component({
  selector: 'app-returns-page',
  imports: [AppIcon, CardComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, ReactiveFormsModule, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="returns-page">
      <ui-card class="inventory-toolbar-card">
        <div class="inventory-toolbar returns-toolbar">
          <label class="search-field">
            Buscar renta
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Cliente, documento o número de renta" />
            </span>
          </label>

          <button type="button" class="btn secondary" (click)="load()">
            <app-icon name="returns" />
            Actualizar
          </button>
        </div>
      </ui-card>

      @if (error()) {
        <ui-error-state title="No se pudieron cargar las devoluciones" [description]="error()" />
      } @else if (loading()) {
        <div class="customer-skeletons">
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
        </div>
      } @else if (!filteredRentals().length) {
        <ui-empty-state title="No hay devoluciones pendientes" description="No encontramos rentas con copias por recibir." />
      } @else {
        <div class="overdue-summary-grid">
          <ui-card>
            <span>Rentas por recibir</span>
            <strong>{{ filteredRentals().length }}</strong>
          </ui-card>
          <ui-card>
            <span>Copias pendientes</span>
            <strong>{{ pendingCopiesCount() }}</strong>
          </ui-card>
          <ui-card>
            <span>Vencidas</span>
            <strong>{{ overdueCount() }}</strong>
          </ui-card>
        </div>

        <ui-card class="rental-table-card">
          <div class="rental-table">
            <div class="rental-row returns-row rental-row-head">
              <span>Renta</span>
              <span>Cliente</span>
              <span>Entrega</span>
              <span>Pendientes</span>
              <span>Total</span>
              <span>Estado</span>
            </div>
            @for (rental of filteredRentals(); track rental.id) {
              <button type="button" class="rental-row returns-row rental-row-button" (click)="openDetail(rental)">
                <strong>#{{ rental.id }}</strong>
                <span>{{ rental.customer?.full_name || 'Cliente' }}<small>{{ rental.customer?.document_number }}</small></span>
                <span>{{ formatDate(rental.expected_return_date) }}<small>{{ dueText(rental) }}</small></span>
                <strong>{{ rental.pending_items_count ?? rental.items_count ?? 0 }}</strong>
                <strong>{{ money(rental.final_amount ?? rental.total_amount) }}</strong>
                <ui-status-badge [status]="statusFor(rental.status_code)" />
              </button>
            }
          </div>
        </ui-card>
      }
    </div>

    <ui-modal [open]="detailOpen()">
      <section class="rental-detail-modal">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="returns" /> Devolución</span>
            <h2>Renta #{{ selectedRental()?.id }}</h2>
            <p>{{ selectedRental()?.customer?.full_name }} · entrega {{ formatDate(selectedRental()?.expected_return_date) }}</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeDetail()">
            <app-icon name="close" />
          </button>
        </div>

        @if (detailLoading()) {
          <ui-skeleton height="4rem" />
          <ui-skeleton height="4rem" />
        } @else if (detailError()) {
          <ui-error-state title="No se pudo cargar el detalle" [description]="detailError()" />
        } @else {
          <div class="rental-detail-summary">
            <div><span>Estado</span><ui-status-badge [status]="statusFor(selectedRental()?.status_code)" /></div>
            <div><span>Entrega</span><strong>{{ formatDate(selectedRental()?.expected_return_date) }}</strong></div>
            <div><span>Total</span><strong>{{ money(selectedRental()?.final_amount ?? selectedRental()?.total_amount ?? 0) }}</strong></div>
          </div>

          <div class="copies-list">
            @for (detail of details(); track detail.id) {
              <div class="copy-row rental-detail-row">
                <div>
                  <strong>{{ detail.item?.title || 'Item' }}</strong>
                  <small>{{ detail.rental_copy?.inventory_code }} · {{ detail.item?.type_code === 'MOVIE' ? 'Película' : 'Videojuego' }}</small>
                </div>
                <div>
                  <strong>{{ money(detail.final_amount) }}</strong>
                  <small>{{ detail.rental_days }} días · atraso {{ detail.late_days }}</small>
                </div>
                <ui-status-badge [status]="detailStatus(detail.status_code)" />
                @if (isReturnable(detail)) {
                  <button type="button" class="secondary-row-action compact-action" (click)="openReturn(detail)">
                    <app-icon name="returns" />
                    Devolver
                  </button>
                }
              </div>
            }
          </div>
        }
      </section>
    </ui-modal>

    <ui-modal [open]="returnOpen()">
      <form class="return-modal" [formGroup]="returnForm" (ngSubmit)="submitReturn()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="returns" /> Devolución</span>
            <h2>{{ returningDetail()?.item?.title || 'Item' }}</h2>
            <p>{{ returningDetail()?.rental_copy?.inventory_code }}</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeReturn()">
            <app-icon name="close" />
          </button>
        </div>

        @if (returnError()) {
          <p class="form-error">{{ returnError() }}</p>
        }

        <section class="form-section">
          <h3><app-icon name="copies" /> Estado de la copia</h3>
          <div class="type-switch three-way-switch">
            @for (option of returnStatusOptions; track option.value) {
              <button
                type="button"
                [class.active]="returnForm.controls.copy_status_code.value === option.value"
                (click)="setReturnStatus(option.value)"
              >
                {{ option.label }}
              </button>
            }
          </div>
          <p class="field-help">{{ selectedReturnStatusHelp() }}</p>
        </section>

        <section class="form-section">
          <h3><app-icon name="overdue" /> Registro</h3>
          <div class="form-grid">
            <label>
              Fecha de devolución
              <input type="date" formControlName="actual_return_date" />
            </label>
            <label class="full-span" [class.invalid]="returnForm.controls.notes.invalid && returnForm.controls.notes.touched">
              Notas
              <textarea formControlName="notes" maxlength="500" placeholder="Observaciones del estado o recepción"></textarea>
              @if (returnForm.controls.notes.invalid && returnForm.controls.notes.touched) {
                <small>Máximo 500 caracteres.</small>
              }
            </label>
          </div>
        </section>

        <div class="dialog-actions sticky-actions">
          <button type="button" class="btn secondary" (click)="closeReturn()">Cancelar</button>
          <button type="submit" class="btn" [disabled]="returning()">
            @if (returning()) {
              <span class="spinner"></span>
            }
            Confirmar devolución
          </button>
        </div>
      </form>
    </ui-modal>
  `,
})
export class ReturnsPage {
  private readonly rentalService = inject(RentalService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly rentals = signal<RentalResponse[]>([]);
  protected readonly details = signal<RentalDetail[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly detailOpen = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detailError = signal('');
  protected readonly selectedRental = signal<RentalResponse | null>(null);
  protected readonly returnOpen = signal(false);
  protected readonly returning = signal(false);
  protected readonly returnError = signal('');
  protected readonly returningDetail = signal<RentalDetail | null>(null);
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly returnStatusOptions: { value: ReturnCopyStatusCode; label: string; help: string }[] = [
    { value: 'AVAILABLE', label: 'Disponible', help: 'La copia vuelve al inventario para alquilarse nuevamente.' },
    { value: 'DAMAGED', label: 'Dañada', help: 'La copia vuelve marcada para revisión antes de volver a alquilarse.' },
    { value: 'LOST', label: 'Perdida', help: 'La copia queda registrada como perdida y se considera el valor de reposición.' },
  ];
  protected readonly returnForm = this.fb.nonNullable.group({
    copy_status_code: this.fb.nonNullable.control<ReturnCopyStatusCode>('AVAILABLE'),
    actual_return_date: this.fb.nonNullable.control(this.today()),
    notes: this.fb.nonNullable.control('', [Validators.maxLength(500)]),
  });
  protected readonly filteredRentals = computed(() => {
    const query = this.query().toLowerCase();
    return this.rentals()
      .filter((rental) => this.hasPendingCopies(rental))
      .filter((rental) => ['OPEN', 'OVERDUE', 'PARTIALLY_RETURNED', 'PARTIALLY_OVERDUE'].includes(rental.status_code))
      .filter((rental) => {
        const haystack = `#${rental.id} ${rental.customer?.full_name ?? ''} ${rental.customer?.document_number ?? ''}`.toLowerCase();
        return !query || haystack.includes(query);
      })
      .sort((a, b) => this.lateDays(b.expected_return_date) - this.lateDays(a.expected_return_date));
  });
  protected readonly pendingCopiesCount = computed(() =>
    this.filteredRentals().reduce((total, rental) => total + (rental.pending_items_count ?? rental.items_count ?? 0), 0),
  );
  protected readonly overdueCount = computed(() =>
    this.filteredRentals().filter((rental) => rental.status_code === 'OVERDUE' || rental.status_code === 'PARTIALLY_OVERDUE').length,
  );

  constructor() {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.query.set(value.trim()));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.rentalService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rentals) => {
          this.rentals.set(rentals);
          this.loading.set(false);
        },
        error: (error) => {
          this.error.set(mapRentalError(error));
          this.loading.set(false);
        },
      });
  }

  openDetail(rental: RentalResponse): void {
    this.selectedRental.set(rental);
    this.detailOpen.set(true);
    this.detailLoading.set(true);
    this.detailError.set('');

    forkJoin({
      rental: this.rentalService.get(rental.id),
      details: this.rentalService.details(rental.id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ rental, details }) => {
          this.selectedRental.set(rental);
          this.details.set(details);
          this.detailLoading.set(false);
        },
        error: (error) => {
          this.detailError.set(mapRentalError(error));
          this.detailLoading.set(false);
        },
      });
  }

  closeDetail(): void {
    this.closeReturn();
    this.detailOpen.set(false);
    this.selectedRental.set(null);
    this.details.set([]);
  }

  openReturn(detail: RentalDetail): void {
    this.returningDetail.set(detail);
    this.returnError.set('');
    this.returnForm.reset({
      copy_status_code: 'AVAILABLE',
      actual_return_date: this.today(),
      notes: '',
    });
    this.returnOpen.set(true);
  }

  closeReturn(): void {
    this.returnOpen.set(false);
    this.returnError.set('');
    this.returning.set(false);
    this.returningDetail.set(null);
  }

  setReturnStatus(status: ReturnCopyStatusCode): void {
    this.returnForm.controls.copy_status_code.setValue(status);
  }

  selectedReturnStatusHelp(): string {
    const status = this.returnForm.controls.copy_status_code.value;
    return this.returnStatusOptions.find((option) => option.value === status)?.help ?? '';
  }

  submitReturn(): void {
    const detail = this.returningDetail();
    if (!detail) {
      return;
    }

    this.returnForm.markAllAsTouched();
    if (this.returnForm.invalid) {
      this.returnError.set('Revisá los datos de la devolución.');
      return;
    }

    const value = this.returnForm.getRawValue();
    this.returning.set(true);
    this.returnError.set('');

    this.rentalService
      .returnDetail(detail.id, {
        copy_status_code: value.copy_status_code,
        actual_return_date: value.actual_return_date || null,
        notes: value.notes.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (returnedDetail) => {
          this.details.update((details) => details.map((item) => (item.id === returnedDetail.id ? returnedDetail : item)));
          this.refreshSelectedRental();
          this.returning.set(false);
          this.closeReturn();
          this.load();
        },
        error: (error) => {
          this.returnError.set(mapRentalError(error));
          this.returning.set(false);
        },
      });
  }

  isReturnable(detail: RentalDetail): boolean {
    return detail.status_code === 'RENTED' || detail.status_code === 'OVERDUE';
  }

  dueText(rental: RentalResponse): string {
    const days = this.lateDays(rental.expected_return_date);
    if (days > 0) {
      return `${days} días de atraso`;
    }
    return 'En fecha';
  }

  lateDays(value: string | undefined): number {
    if (!value) {
      return 0;
    }
    const due = new Date(`${value}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(0, Math.floor((today.getTime() - due.getTime()) / 86_400_000));
  }

  statusFor(status: string | undefined): string {
    const map: Record<string, string> = {
      OPEN: 'open',
      OVERDUE: 'overdue',
      PARTIALLY_RETURNED: 'partial',
      PARTIALLY_OVERDUE: 'overdue',
      CLOSED: 'returned',
      CANCELLED: 'cancelled',
    };
    return map[status ?? ''] ?? 'pending';
  }

  detailStatus(status: string): string {
    const map: Record<string, string> = {
      RENTED: 'rented',
      OVERDUE: 'overdue',
      RETURNED: 'returned',
      LOST: 'lost',
      CANCELLED: 'cancelled',
    };
    return map[status] ?? 'pending';
  }

  formatDate(value: string | undefined): string {
    if (!value) {
      return '';
    }
    return new Intl.DateTimeFormat('es-AR').format(new Date(`${value}T00:00:00`));
  }

  money(value: number): string {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value);
  }

  private hasPendingCopies(rental: RentalResponse): boolean {
    return (rental.pending_items_count ?? rental.items_count ?? 0) > 0;
  }

  private refreshSelectedRental(): void {
    const selected = this.selectedRental();
    if (!selected) {
      return;
    }

    this.rentalService
      .get(selected.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rental) => this.selectedRental.set(rental),
      });
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
