import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';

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
import { RentalCopy, RentalItem } from '../../inventory/inventory.models';
import { InventoryService, RentalCopyWithItem, mapInventoryError } from '../../inventory/inventory.service';

type CopyStatusFilter = 'ALL' | 'AVAILABLE' | 'RENTED' | 'DAMAGED' | 'LOST' | 'MAINTENANCE';

@Component({
  selector: 'app-copies-page',
  imports: [AppIcon, ButtonComponent, CardComponent, EmptyStateComponent, ErrorStateComponent, ModalComponent, ReactiveFormsModule, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="copies-page">
      <ui-card class="inventory-toolbar-card">
        <div class="copies-toolbar">
          <label class="search-field">
            Buscar copia
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Código, título o tipo" />
            </span>
          </label>

          <div class="inventory-filters copy-status-filters">
            @for (option of statusFilters; track option.value) {
              <button type="button" [class.active]="statusFilter() === option.value" (click)="setStatusFilter(option.value)">
                {{ option.label }}
              </button>
            }
          </div>

          @if (canManageInventory()) {
            <button type="button" class="btn" (click)="openCreate()">
              <app-icon name="plus" />
              Nueva copia
            </button>
          }
        </div>
      </ui-card>

      @if (error()) {
        <ui-error-state title="No se pudieron cargar las copias" [description]="error()" />
      } @else if (loading()) {
        <div class="customer-skeletons">
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
        </div>
      } @else if (!filteredCopies().length) {
        <ui-empty-state title="No hay copias para mostrar" description="No encontramos copias con esos filtros." />
      } @else {
        <div class="overdue-summary-grid">
          <ui-card>
            <span>Copias registradas</span>
            <strong>{{ filteredCopies().length }}</strong>
          </ui-card>
          <ui-card>
            <span>Disponibles</span>
            <strong>{{ countByStatus('AVAILABLE') }}</strong>
          </ui-card>
          <ui-card>
            <span>Fuera de alquiler</span>
            <strong>{{ unavailableCount() }}</strong>
          </ui-card>
        </div>

        <ui-card class="rental-table-card">
          <div class="rental-table copies-table">
            <div class="rental-row copy-table-row rental-row-head">
              <span>Código</span>
              <span>Título</span>
              <span>Tipo</span>
              <span>Copia</span>
              <span>Estado</span>
            </div>
            @for (copy of filteredCopies(); track copy.id) {
              <div class="rental-row copy-table-row">
                <strong>{{ copy.inventory_code }}</strong>
                <span>{{ copy.item.title }}<small>{{ copy.item.genre_name || 'Sin género' }}</small></span>
                <span>{{ typeLabel(copy.item) }}</span>
                <span>#{{ copy.copy_number }}</span>
                <ui-status-badge [status]="copyStatus(copy)" />
              </div>
            }
          </div>
        </ui-card>
      }
    </div>

    <ui-modal [open]="createOpen()">
      <form class="copy-modal" [formGroup]="copyForm" (ngSubmit)="createCopy()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="copies" /> Copias</span>
            <h2>Nueva copia</h2>
            <p>Registrá una copia física para un título del inventario.</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeCreate()">
            <app-icon name="close" />
          </button>
        </div>

        @if (createError()) {
          <p class="form-error">{{ createError() }}</p>
        }

        @if (itemsLoading()) {
          <ui-skeleton height="4rem" />
          <ui-skeleton height="4rem" />
        } @else {
          <section class="form-section">
            <h3><app-icon name="inventory" /> Título</h3>
            <label>
              Película o videojuego
              <select formControlName="rental_item_id" (change)="onSelectedItemChange()">
                <option [ngValue]="0">Seleccionar</option>
                @for (item of items(); track item.id) {
                  <option [ngValue]="item.id">{{ item.title }} · {{ typeLabel(item) }}</option>
                }
              </select>
            </label>
          </section>

          <section class="form-section">
            <h3><app-icon name="document" /> Identificación</h3>
            <div class="form-grid">
              <label>
                Próxima copia
                <input [value]="nextCopyNumber()" disabled />
              </label>
              <label [class.invalid]="copyForm.controls.inventory_code.invalid && copyForm.controls.inventory_code.touched">
                Código de inventario
                <input formControlName="inventory_code" />
                @if (copyForm.controls.inventory_code.invalid && copyForm.controls.inventory_code.touched) {
                  <small>Ingresá un código de hasta 80 caracteres.</small>
                }
              </label>
            </div>
          </section>
        }

        <div class="dialog-actions sticky-actions">
          <button type="button" class="btn secondary" (click)="closeCreate()">Cancelar</button>
          <ui-button type="submit" [loading]="creating()" [disabled]="copyForm.invalid || !selectedItem()">Registrar copia</ui-button>
        </div>
      </form>
    </ui-modal>
  `,
})
export class CopiesPage {
  private readonly inventoryService = inject(InventoryService);
  private readonly permissionService = inject(PermissionService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly copies = signal<RentalCopyWithItem[]>([]);
  protected readonly items = signal<RentalItem[]>([]);
  protected readonly selectedItemCopies = signal<RentalCopy[]>([]);
  protected readonly loading = signal(true);
  protected readonly itemsLoading = signal(false);
  protected readonly error = signal('');
  protected readonly createError = signal('');
  protected readonly creating = signal(false);
  protected readonly createOpen = signal(false);
  protected readonly query = signal('');
  protected readonly statusFilter = signal<CopyStatusFilter>('ALL');
  protected readonly canManageInventory = computed(() => this.permissionService.hasPermission('inventory:manage'));
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly copyForm = this.fb.nonNullable.group({
    rental_item_id: this.fb.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    inventory_code: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
  });
  protected readonly statusFilters: { value: CopyStatusFilter; label: string }[] = [
    { value: 'ALL', label: 'Todas' },
    { value: 'AVAILABLE', label: 'Disponibles' },
    { value: 'RENTED', label: 'Alquiladas' },
    { value: 'DAMAGED', label: 'Dañadas' },
    { value: 'LOST', label: 'Perdidas' },
    { value: 'MAINTENANCE', label: 'Mantenimiento' },
  ];
  protected readonly filteredCopies = computed(() => {
    const query = this.query().toLowerCase();
    const status = this.statusFilter();
    return this.copies()
      .filter((copy) => status === 'ALL' || copy.status_code === status)
      .filter((copy) => {
        const haystack = `${copy.inventory_code} ${copy.item.title} ${copy.item_type_code ?? ''} ${copy.status_name ?? ''}`.toLowerCase();
        return !query || haystack.includes(query);
      })
      .sort((a, b) => a.inventory_code.localeCompare(b.inventory_code));
  });
  protected readonly selectedItem = computed(() => {
    const itemId = this.copyForm.controls.rental_item_id.value;
    return this.items().find((item) => item.id === itemId) ?? null;
  });
  protected readonly nextCopyNumber = computed(() => {
    const numbers = this.selectedItemCopies().map((copy) => copy.copy_number);
    return numbers.length ? Math.max(...numbers) + 1 : 1;
  });
  protected readonly unavailableCount = computed(() =>
    this.filteredCopies().filter((copy) => ['DAMAGED', 'LOST', 'MAINTENANCE'].includes(copy.status_code ?? '')).length,
  );

  constructor() {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.query.set(value.trim()));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.inventoryService
      .listAllCopiesWithItems()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (copies) => {
          this.copies.set(copies);
          this.loading.set(false);
        },
        error: (error) => {
          this.error.set(mapInventoryError(error));
          this.loading.set(false);
        },
      });
  }

  setStatusFilter(filter: CopyStatusFilter): void {
    this.statusFilter.set(filter);
  }

  countByStatus(status: string): number {
    return this.filteredCopies().filter((copy) => copy.status_code === status).length;
  }

  openCreate(): void {
    this.createError.set('');
    this.createOpen.set(true);
    this.copyForm.reset({ rental_item_id: 0, inventory_code: '' });
    this.selectedItemCopies.set([]);
    this.loadItemsForCreate();
  }

  closeCreate(): void {
    if (this.creating()) {
      return;
    }
    this.createOpen.set(false);
    this.createError.set('');
    this.copyForm.reset({ rental_item_id: 0, inventory_code: '' });
    this.selectedItemCopies.set([]);
  }

  onSelectedItemChange(): void {
    const item = this.selectedItem();
    this.selectedItemCopies.set([]);
    this.copyForm.controls.inventory_code.setValue('');
    if (!item) {
      return;
    }

    this.inventoryService
      .listCopiesByItem(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (copies) => {
          this.selectedItemCopies.set(copies);
          this.copyForm.controls.inventory_code.setValue(this.suggestCopyCode(item, this.nextCopyNumber()));
        },
        error: (error) => this.createError.set(mapInventoryError(error)),
      });
  }

  createCopy(): void {
    const item = this.selectedItem();
    if (!item || this.copyForm.invalid || this.creating()) {
      this.copyForm.markAllAsTouched();
      return;
    }

    this.creating.set(true);
    this.createError.set('');

    this.inventoryService
      .createCopy({
        rental_item_id: item.id,
        copy_number: this.nextCopyNumber(),
        inventory_code: this.copyForm.controls.inventory_code.value.trim(),
      })
      .pipe(finalize(() => this.creating.set(false)))
      .subscribe({
        next: (copy) => {
          const withItem: RentalCopyWithItem = { ...copy, item };
          this.copies.update((copies) => [...copies, withItem]);
          this.selectedItemCopies.update((copies) => [...copies, copy]);
          this.copyForm.controls.inventory_code.setValue(this.suggestCopyCode(item, this.nextCopyNumber()));
        },
        error: (error) => this.createError.set(mapInventoryError(error)),
      });
  }

  copyStatus(copy: RentalCopy): string {
    const map: Record<string, string> = {
      AVAILABLE: 'available',
      RENTED: 'rented',
      MAINTENANCE: 'maintenance',
      DAMAGED: 'damaged',
      LOST: 'lost',
    };
    return map[copy.status_code ?? ''] ?? 'pending';
  }

  typeLabel(item: RentalItem): string {
    if (item.item_type_code === 'MOVIE') {
      return 'Película';
    }
    if (item.item_type_code === 'VIDEOGAME') {
      return 'Videojuego';
    }
    return 'Item';
  }

  private loadItemsForCreate(): void {
    this.itemsLoading.set(true);
    forkJoin({
      items: this.inventoryService.listItems(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          this.items.set(items);
          this.itemsLoading.set(false);
        },
        error: (error) => {
          this.createError.set(mapInventoryError(error));
          this.itemsLoading.set(false);
        },
      });
  }

  private suggestCopyCode(item: RentalItem, copyNumber: number): string {
    const prefix = item.item_type_code === 'MOVIE' ? 'MOV' : item.item_type_code === 'VIDEOGAME' ? 'VID' : 'ITM';
    return `${prefix}-${item.id.toString().padStart(4, '0')}-${copyNumber.toString().padStart(2, '0')}`;
  }
}
