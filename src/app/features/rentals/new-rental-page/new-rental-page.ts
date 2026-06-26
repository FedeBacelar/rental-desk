import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';

import { Customer } from '../../customers/customer.models';
import { CustomerService } from '../../customers/customer.service';
import { InventoryService } from '../../inventory/inventory.service';
import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '../../../shared/ui/primitives';
import { AvailableRentalCopy, RentalResponse } from '../rental.models';
import { RentalService, mapRentalError } from '../rental.service';

@Component({
  selector: 'app-new-rental-page',
  imports: [AppIcon, BadgeComponent, ButtonComponent, CardComponent, EmptyStateComponent, ErrorStateComponent, ReactiveFormsModule, SkeletonComponent],
  template: `
    <div class="new-rental-page">
      @if (createdRental()) {
        <ui-card class="rental-success-card">
          <div>
            <span class="modal-kicker"><app-icon name="rentals" /> Renta registrada</span>
            <h2>Renta #{{ createdRental()?.id }}</h2>
            <p>{{ createdRental()?.customer?.full_name }} · devolución esperada {{ formatDate(createdRental()?.expected_return_date) }}</p>
          </div>
          <ui-button (click)="startAnother()">Registrar otra renta</ui-button>
        </ui-card>
      }

      @if (error()) {
        <ui-error-state title="No se pudo preparar la renta" [description]="error()" />
      } @else if (loading()) {
        <div class="rental-workflow">
          <ui-skeleton height="24rem" />
          <ui-skeleton height="24rem" />
          <ui-skeleton height="24rem" />
        </div>
      } @else {
        <div class="rental-workflow">
          <ui-card class="workflow-panel">
            <section class="workflow-section">
              <h2><app-icon name="customers" /> Cliente</h2>
              <label class="search-field compact-search">
                Buscar
                <span>
                  <app-icon name="search" />
                  <input [formControl]="customerSearch" placeholder="Nombre o documento" />
                </span>
              </label>

              <div class="choice-list">
                @for (customer of filteredCustomers(); track customer.id) {
                  <button type="button" class="choice-row" [class.active]="selectedCustomer()?.id === customer.id" (click)="selectedCustomer.set(customer)">
                    <span>
                      <strong>{{ customer.full_name || customer.first_name + ' ' + customer.last_name }}</strong>
                      <small>{{ customer.document_number }}</small>
                    </span>
                    @if (selectedCustomer()?.id === customer.id) {
                      <ui-badge tone="success">Seleccionado</ui-badge>
                    }
                  </button>
                } @empty {
                  <ui-empty-state title="Sin clientes" description="No encontramos clientes con esa búsqueda." />
                }
              </div>
            </section>
          </ui-card>

          <ui-card class="workflow-panel">
            <section class="workflow-section">
              <h2><app-icon name="copies" /> Copias disponibles</h2>
              <label class="search-field compact-search">
                Buscar
                <span>
                  <app-icon name="search" />
                  <input [formControl]="copySearch" placeholder="Título o código" />
                </span>
              </label>

              <div class="choice-list">
                @for (copy of filteredCopies(); track copy.id) {
                  <button type="button" class="choice-row" [class.active]="isCopySelected(copy.id)" (click)="toggleCopy(copy)">
                    <span>
                      <strong>{{ copy.item_title || 'Item sin título' }}</strong>
                      <small>{{ copy.inventory_code }} · Copia {{ copy.copy_number }}</small>
                    </span>
                    <ui-badge [tone]="copy.item_type_code === 'MOVIE' ? 'info' : 'neutral'">{{ copy.item_type_code === 'MOVIE' ? 'Película' : 'Videojuego' }}</ui-badge>
                  </button>
                } @empty {
                  <ui-empty-state title="Sin copias disponibles" description="No hay copias disponibles para alquilar." />
                }
              </div>
            </section>
          </ui-card>

          <ui-card class="workflow-panel">
            <form class="workflow-section rental-summary" [formGroup]="form" (ngSubmit)="createRental()">
              <h2><app-icon name="reports" /> Resumen</h2>
              <label>
                Fecha esperada de devolución
                <input type="date" formControlName="expected_return_date" [min]="minReturnDate" />
              </label>

              <div class="summary-block">
                <span>Cliente</span>
                <strong>{{ selectedCustomer()?.full_name || 'Sin seleccionar' }}</strong>
              </div>
              <div class="summary-block">
                <span>Copias</span>
                <strong>{{ selectedCopies().length }}</strong>
              </div>

              @if (selectedCopies().length) {
                <div class="selected-copy-list">
                  @for (copy of selectedCopies(); track copy.id) {
                    <span>{{ copy.inventory_code }}</span>
                  }
                </div>
              }

              @if (submitError()) {
                <p class="form-error">{{ submitError() }}</p>
              }

              <ui-button type="submit" [loading]="submitting()" [disabled]="!canSubmit()">Confirmar renta</ui-button>
            </form>
          </ui-card>
        </div>
      }
    </div>
  `,
})
export class NewRentalPage {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly inventoryService = inject(InventoryService);
  private readonly rentalService = inject(RentalService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly submitError = signal('');
  protected readonly submitting = signal(false);
  protected readonly customers = signal<Customer[]>([]);
  protected readonly copies = signal<AvailableRentalCopy[]>([]);
  protected readonly selectedCustomer = signal<Customer | null>(null);
  protected readonly selectedCopies = signal<AvailableRentalCopy[]>([]);
  protected readonly createdRental = signal<RentalResponse | null>(null);
  protected readonly customerSearch = this.fb.nonNullable.control('');
  protected readonly copySearch = this.fb.nonNullable.control('');
  protected readonly customerQuery = signal('');
  protected readonly copyQuery = signal('');
  protected readonly minReturnDate = tomorrowIso();
  protected readonly form = this.fb.nonNullable.group({
    expected_return_date: [this.minReturnDate, [Validators.required]],
  });

  protected readonly filteredCustomers = computed(() => {
    const query = this.customerQuery().toLowerCase();
    return this.customers().filter((customer) => {
      const haystack = `${customer.full_name ?? ''} ${customer.first_name} ${customer.last_name} ${customer.document_number}`.toLowerCase();
      return !query || haystack.includes(query);
    });
  });
  protected readonly filteredCopies = computed(() => {
    const query = this.copyQuery().toLowerCase();
    return this.copies().filter((copy) => {
      const haystack = `${copy.item_title ?? ''} ${copy.inventory_code}`.toLowerCase();
      return !query || haystack.includes(query);
    });
  });
  protected readonly canSubmit = computed(
    () => !!this.selectedCustomer() && this.selectedCopies().length > 0 && this.form.valid && !this.submitting(),
  );

  constructor() {
    this.customerSearch.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.customerQuery.set(value.trim()));
    this.copySearch.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.copyQuery.set(value.trim()));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      customers: this.customerService.listActive(),
      copies: this.inventoryService.listAvailableCopies(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ customers, copies }) => {
          this.customers.set(customers);
          this.copies.set(copies);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('No se pudo cargar la información para registrar la renta.');
          this.loading.set(false);
        },
      });
  }

  toggleCopy(copy: AvailableRentalCopy): void {
    this.selectedCopies.update((copies) =>
      copies.some((item) => item.id === copy.id) ? copies.filter((item) => item.id !== copy.id) : [...copies, copy],
    );
  }

  isCopySelected(copyId: number): boolean {
    return this.selectedCopies().some((copy) => copy.id === copyId);
  }

  createRental(): void {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    const customer = this.selectedCustomer();
    if (!customer) {
      return;
    }

    this.submitting.set(true);
    this.submitError.set('');
    this.rentalService
      .create({
        customer_id: customer.id,
        expected_return_date: this.form.controls.expected_return_date.value,
        rental_copy_ids: this.selectedCopies().map((copy) => copy.id),
      })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (rental) => {
          this.createdRental.set(rental);
          this.selectedCustomer.set(null);
          this.selectedCopies.set([]);
          this.load();
        },
        error: (error) => this.submitError.set(mapRentalError(error)),
      });
  }

  startAnother(): void {
    this.createdRental.set(null);
    this.form.reset({ expected_return_date: this.minReturnDate });
  }

  formatDate(value: string | undefined): string {
    if (!value) {
      return '';
    }
    return new Intl.DateTimeFormat('es-AR').format(new Date(`${value}T00:00:00`));
  }
}

function tomorrowIso(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}
