import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';

import { PermissionService } from '../../../core/permissions/permission.service';
import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  ItemCoverComponent,
  ModalComponent,
  SkeletonComponent,
  StatusBadgeComponent,
} from '../../../shared/ui/primitives';
import { CatalogOption, RentalCopy, RentalItem } from '../inventory.models';
import { InventoryService, mapInventoryError } from '../inventory.service';

@Component({
  selector: 'app-inventory-page',
  imports: [
    AppIcon,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    ItemCoverComponent,
    ModalComponent,
    ReactiveFormsModule,
    SkeletonComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="inventory-page">
      <ui-card class="inventory-toolbar-card">
        <div class="inventory-toolbar">
          <label class="search-field">
            Buscar item
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Título, género o clasificación" />
            </span>
          </label>

          <div class="inventory-filters">
            <button type="button" [class.active]="typeFilter() === 'ALL'" (click)="typeFilter.set('ALL')">Todos</button>
            <button type="button" [class.active]="typeFilter() === 'MOVIE'" (click)="typeFilter.set('MOVIE')">Películas</button>
            <button type="button" [class.active]="typeFilter() === 'VIDEOGAME'" (click)="typeFilter.set('VIDEOGAME')">Videojuegos</button>
          </div>

          @if (canManageInventory()) {
            <ui-button (click)="openCreate()">Nuevo item</ui-button>
          }
        </div>
      </ui-card>

      @if (notice()) {
        <p class="form-notice">{{ notice() }}</p>
      }

      @if (error()) {
        <ui-error-state title="No se pudo cargar el inventario" [description]="error()" />
      } @else if (loading()) {
        <div class="inventory-grid">
          <ui-skeleton height="17rem" />
          <ui-skeleton height="17rem" />
          <ui-skeleton height="17rem" />
        </div>
      } @else if (!filteredItems().length) {
        <ui-empty-state
          title="No hay items para mostrar"
          [description]="searchTerm() ? 'Probá con otra búsqueda o filtro.' : 'Todavía no hay películas o videojuegos cargados.'"
        />
      } @else {
        <div class="inventory-grid">
          @for (item of filteredItems(); track item.id) {
            <ui-card class="inventory-item-card">
              <ui-item-cover [src]="item.cover_image_url || coverUrl(item.id)" [alt]="item.title" />
              <div class="inventory-item-body">
                <div class="inventory-item-title">
                  <strong>{{ item.title }}</strong>
                  <ui-badge tone="info">{{ typeLabel(item) }}</ui-badge>
                </div>
                <p>{{ item.description || 'Sin descripción cargada' }}</p>
                <div class="inventory-meta">
                  <span>{{ item.genre_name || 'Sin género' }}</span>
                  <span>{{ item.age_rating || 'Sin clasificación' }}</span>
                </div>
                <div class="price-row">
                  <span>Alquiler diario</span>
                  <strong>{{ money(item.base_daily_price) }}</strong>
                </div>
                <button type="button" class="secondary-row-action" (click)="openCopies(item)">
                  <app-icon name="copies" /> Copias
                </button>
              </div>
            </ui-card>
          }
        </div>
      }
    </div>

    <ui-modal [open]="createOpen()">
      <form class="inventory-form" [formGroup]="createForm" (ngSubmit)="createItem()">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="inventory" /> Inventario</span>
            <h2>Nuevo item</h2>
            <p>Registrá una película o videojuego para luego cargar sus copias.</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeCreate()">
            <app-icon name="close" />
          </button>
        </div>

        <div class="type-switch wide-switch">
          <button type="button" [class.active]="createForm.controls.item_type.value === 'MOVIE'" (click)="setItemType('MOVIE')">
            <app-icon name="rentals" /> Película
          </button>
          <button type="button" [class.active]="createForm.controls.item_type.value === 'VIDEOGAME'" (click)="setItemType('VIDEOGAME')">
            <app-icon name="catalogs" /> Videojuego
          </button>
        </div>

        <section class="form-section">
          <h3><app-icon name="catalogs" /> Datos principales</h3>
          <div class="form-grid">
            <label>
              Título
              <input formControlName="title" />
            </label>
            <label>
              Género
              <select formControlName="genre_id">
                <option [ngValue]="0">Seleccionar</option>
                @for (genre of genres(); track genre.id) {
                  <option [ngValue]="genre.id">{{ genre.name }}</option>
                }
              </select>
            </label>
            <label>
              Clasificación
              <input formControlName="age_rating" placeholder="ATP, 13, M..." />
            </label>
            <label class="full-span">
              Descripción
              <textarea formControlName="description" rows="3"></textarea>
            </label>
          </div>
        </section>

        <section class="form-section">
          <h3><app-icon name="image" /> Imagen</h3>
          <div class="cover-picker-row">
            <label class="cover-picker" for="cover-file">
              <img [src]="coverPreview() || fallbackCover" alt="Vista previa de portada" />
              <span>{{ coverPreview() ? 'Cambiar imagen' : 'Seleccionar imagen' }}</span>
              <input id="cover-file" type="file" accept="image/*" (change)="onCoverSelected($event)" />
            </label>
            <div class="cover-copy">
              <strong>{{ selectedCoverName() || 'Sin imagen seleccionada' }}</strong>
              <p>Se usará como portada del item.</p>
              @if (coverPreview()) {
                <button type="button" class="text-button" (click)="clearCover()">Quitar imagen</button>
              }
            </div>
          </div>
        </section>

        <section class="form-section">
          <h3><app-icon name="reports" /> Precios y cargos</h3>
          <div class="form-grid three-cols">
            <label>
              Precio de alquiler por día
              <input type="number" min="0" formControlName="base_daily_price" />
            </label>
            <label>
              Recargo por día de atraso
              <input type="number" min="0" formControlName="late_fee_per_day" />
            </label>
            <label>
              Valor de reposición por pérdida
              <input type="number" min="0" formControlName="replacement_cost" />
            </label>
          </div>
        </section>

        <section class="form-section">
          <h3>
            <app-icon [name]="createForm.controls.item_type.value === 'MOVIE' ? 'rentals' : 'catalogs'" />
            {{ createForm.controls.item_type.value === 'MOVIE' ? 'Datos de película' : 'Datos de videojuego' }}
          </h3>
          <div class="form-grid">
            @if (createForm.controls.item_type.value === 'MOVIE') {
              <label>
                Duración
                <input type="number" min="1" formControlName="duration_minutes" />
              </label>
              <label>
                Director
                <input formControlName="director" />
              </label>
              <label>
                Idioma original
                <input formControlName="original_language" />
              </label>
            } @else {
              <label>
                Plataforma
                <select formControlName="platform_id">
                  <option [ngValue]="0">Seleccionar</option>
                  @for (platform of platforms(); track platform.id) {
                    <option [ngValue]="platform.id">{{ platform.name }}</option>
                  }
                </select>
              </label>
              <label>
                Publisher
                <input formControlName="publisher" />
              </label>
              <label class="checkbox-line">
                <input type="checkbox" formControlName="multiplayer" />
                Multijugador
              </label>
            }
          </div>
        </section>

        @if (createForm.invalid && createForm.touched) {
          <p class="form-error">Revisá los campos obligatorios antes de guardar.</p>
        }

        @if (createError()) {
          <p class="form-error">{{ createError() }}</p>
        }

        <div class="dialog-actions form-actions sticky-actions">
          <ui-button variant="secondary" (click)="closeCreate()">Cancelar</ui-button>
          <ui-button type="submit" [loading]="creating()" [disabled]="createForm.invalid">Guardar item</ui-button>
        </div>
      </form>
    </ui-modal>

    <ui-modal [open]="copiesOpen()">
      <section class="copies-modal">
        <div class="modal-title-row">
          <div class="modal-title-copy">
            <span class="modal-kicker"><app-icon name="copies" /> Copias</span>
            <h2>{{ selectedItem()?.title }}</h2>
            <p>{{ typeLabel(selectedItem()) }} · {{ selectedItem()?.genre_name || 'Sin género' }}</p>
          </div>
          <button type="button" class="plain-icon-button" aria-label="Cerrar" (click)="closeCopies()">
            <app-icon name="close" />
          </button>
        </div>

        @if (copiesError()) {
          <ui-error-state title="No se pudieron cargar las copias" [description]="copiesError()" />
        } @else if (copiesLoading()) {
          <ui-skeleton height="4rem" />
          <ui-skeleton height="4rem" />
        } @else {
          <div class="copy-summary">
            <div>
              <strong>{{ copies().length }}</strong>
              <span>copias registradas</span>
            </div>
            <div>
              <strong>{{ availableCopiesCount() }}</strong>
              <span>disponibles</span>
            </div>
          </div>

          @if (copies().length) {
            <div class="copies-list">
              @for (copy of copies(); track copy.id) {
                <div class="copy-row">
                  <div>
                    <strong>{{ copy.inventory_code }}</strong>
                    <small>Copia {{ copy.copy_number }}</small>
                  </div>
                  <ui-status-badge [status]="copyStatus(copy)" />
                </div>
              }
            </div>
          } @else {
            <ui-empty-state title="Sin copias registradas" description="Registrá la primera copia física para este item." />
          }
        }

        @if (canManageInventory()) {
          <form class="copy-create-box" [formGroup]="copyForm" (ngSubmit)="createCopy()">
            <div>
              <h3><app-icon name="plus" /> Registrar copia</h3>
              <p>Próxima copia: <strong>{{ nextCopyNumber() }}</strong></p>
            </div>
            <label>
              Código de inventario
              <input formControlName="inventory_code" />
            </label>
            @if (copyCreateError()) {
              <p class="form-error">{{ copyCreateError() }}</p>
            }
            <div class="dialog-actions">
              <ui-button type="submit" [loading]="copyCreating()" [disabled]="copyForm.invalid">Registrar copia</ui-button>
            </div>
          </form>
        }
      </section>
    </ui-modal>
  `,
})
export class InventoryPage {
  private readonly fb = inject(FormBuilder);
  private readonly inventoryService = inject(InventoryService);
  private readonly permissionService = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly items = signal<RentalItem[]>([]);
  protected readonly genres = signal<CatalogOption[]>([]);
  protected readonly platforms = signal<CatalogOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly createOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly createError = signal('');
  protected readonly typeFilter = signal<'ALL' | 'MOVIE' | 'VIDEOGAME'>('ALL');
  protected readonly searchTerm = signal('');
  protected readonly coverPreview = signal<string | null>(null);
  protected readonly selectedCoverName = signal('');
  protected readonly copiesOpen = signal(false);
  protected readonly copiesLoading = signal(false);
  protected readonly copies = signal<RentalCopy[]>([]);
  protected readonly copiesError = signal('');
  protected readonly copyCreating = signal(false);
  protected readonly copyCreateError = signal('');
  protected readonly selectedItem = signal<RentalItem | null>(null);
  protected readonly fallbackCover = 'assets/images/item-cover-fallback.png';
  protected readonly canManageInventory = computed(() => this.permissionService.hasPermission('inventory:manage'));
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly filteredItems = computed(() => {
    const query = this.searchTerm().toLowerCase();
    return this.items().filter((item) => {
      const matchesType = this.typeFilter() === 'ALL' || item.item_type_code === this.typeFilter();
      const haystack = `${item.title} ${item.genre_name ?? ''} ${item.age_rating ?? ''}`.toLowerCase();
      return matchesType && (!query || haystack.includes(query));
    });
  });

  protected readonly createForm = this.fb.nonNullable.group({
    item_type: ['MOVIE' as 'MOVIE' | 'VIDEOGAME', [Validators.required]],
    title: ['', [Validators.required, Validators.maxLength(180)]],
    genre_id: [0, [Validators.required, Validators.min(1)]],
    description: [''],
    age_rating: [''],
    cover_image_url: [''],
    base_daily_price: [0, [Validators.required, Validators.min(0)]],
    late_fee_per_day: [0, [Validators.required, Validators.min(0)]],
    replacement_cost: [0, [Validators.required, Validators.min(0)]],
    duration_minutes: [90, [Validators.required, Validators.min(1)]],
    director: [''],
    original_language: [''],
    platform_id: [0],
    publisher: [''],
    multiplayer: [false],
  });
  protected readonly copyForm = this.fb.nonNullable.group({
    inventory_code: ['', [Validators.required, Validators.maxLength(80)]],
  });
  protected readonly nextCopyNumber = computed(() => {
    const numbers = this.copies().map((copy) => copy.copy_number);
    return numbers.length ? Math.max(...numbers) + 1 : 1;
  });
  protected readonly availableCopiesCount = computed(() => this.copies().filter((copy) => copy.status_code === 'AVAILABLE').length);

  constructor() {
    this.configureTypeValidators('MOVIE');
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.searchTerm.set(value.trim()));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      items: this.inventoryService.listItems(),
      genres: this.inventoryService.listGenres(),
      platforms: this.inventoryService.listPlatforms(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, genres, platforms }) => {
          this.items.set(items);
          this.genres.set(genres);
          this.platforms.set(platforms);
          this.loading.set(false);
        },
        error: (error) => {
          this.error.set(mapInventoryError(error));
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
    this.resetCreateForm();
  }

  onCoverSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      return;
    }

    const previousPreview = this.coverPreview();
    if (previousPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(previousPreview);
    }

    const preview = URL.createObjectURL(file);
    this.coverPreview.set(preview);
    this.selectedCoverName.set(file.name);
    this.createForm.controls.cover_image_url.setValue(file.name);
  }

  clearCover(): void {
    const previousPreview = this.coverPreview();
    if (previousPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(previousPreview);
    }
    this.coverPreview.set(null);
    this.selectedCoverName.set('');
    this.createForm.controls.cover_image_url.setValue('');
  }

  setItemType(type: 'MOVIE' | 'VIDEOGAME'): void {
    this.createForm.controls.item_type.setValue(type);
    this.configureTypeValidators(type);
  }

  createItem(): void {
    if (this.createForm.invalid || this.creating()) {
      this.createForm.markAllAsTouched();
      return;
    }

    const raw = this.createForm.getRawValue();
    const request =
      raw.item_type === 'MOVIE'
        ? this.inventoryService.createMovie({
            genre_id: raw.genre_id,
            title: raw.title.trim(),
            description: optional(raw.description),
            age_rating: optional(raw.age_rating),
            base_daily_price: raw.base_daily_price,
            late_fee_per_day: raw.late_fee_per_day,
            replacement_cost: raw.replacement_cost,
            duration_minutes: raw.duration_minutes,
            director: raw.director.trim(),
            original_language: raw.original_language.trim(),
            cover_image_url: optional(raw.cover_image_url),
          })
        : this.inventoryService.createVideogame({
            genre_id: raw.genre_id,
            title: raw.title.trim(),
            description: optional(raw.description),
            age_rating: optional(raw.age_rating),
            base_daily_price: raw.base_daily_price,
            late_fee_per_day: raw.late_fee_per_day,
            replacement_cost: raw.replacement_cost,
            platform_id: raw.platform_id,
            publisher: raw.publisher.trim(),
            multiplayer: raw.multiplayer,
            cover_image_url: optional(raw.cover_image_url),
          });

    this.creating.set(true);
    this.createError.set('');

    request.pipe(finalize(() => this.creating.set(false))).subscribe({
      next: () => {
        this.notice.set('Item guardado.');
        this.createOpen.set(false);
        this.resetCreateForm();
        this.load();
      },
      error: (error) => this.createError.set(mapInventoryError(error)),
    });
  }

  coverUrl(itemId: number): string {
    return this.inventoryService.coverUrl(itemId);
  }

  openCopies(item: RentalItem): void {
    this.selectedItem.set(item);
    this.copiesOpen.set(true);
    this.loadCopies(item);
  }

  closeCopies(): void {
    if (this.copyCreating()) {
      return;
    }
    this.copiesOpen.set(false);
    this.selectedItem.set(null);
    this.copies.set([]);
    this.copyCreateError.set('');
    this.copyForm.reset({ inventory_code: '' });
  }

  createCopy(): void {
    const item = this.selectedItem();
    if (!item || this.copyForm.invalid || this.copyCreating()) {
      this.copyForm.markAllAsTouched();
      return;
    }

    this.copyCreating.set(true);
    this.copyCreateError.set('');

    this.inventoryService
      .createCopy({
        rental_item_id: item.id,
        copy_number: this.nextCopyNumber(),
        inventory_code: this.copyForm.controls.inventory_code.value.trim(),
      })
      .pipe(finalize(() => this.copyCreating.set(false)))
      .subscribe({
        next: (copy) => {
          this.copies.update((copies) => [...copies, copy].sort((a, b) => a.copy_number - b.copy_number));
          this.copyForm.reset({ inventory_code: this.suggestCopyCode(item, this.nextCopyNumber()) });
        },
        error: (error) => this.copyCreateError.set(mapInventoryError(error)),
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

  typeLabel(item: RentalItem | null): string {
    if (!item) {
      return 'Item';
    }
    if (item.item_type_code === 'MOVIE') {
      return 'Película';
    }
    if (item.item_type_code === 'VIDEOGAME') {
      return 'Videojuego';
    }
    return item.item_type_name ?? 'Item';
  }

  money(value: number): string {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(value);
  }

  private resetCreateForm(): void {
    this.clearCover();
    this.createForm.reset({
      item_type: 'MOVIE',
      title: '',
      genre_id: 0,
      description: '',
      age_rating: '',
      cover_image_url: '',
      base_daily_price: 0,
      late_fee_per_day: 0,
      replacement_cost: 0,
      duration_minutes: 90,
      director: '',
      original_language: '',
      platform_id: 0,
      publisher: '',
      multiplayer: false,
    });
    this.configureTypeValidators('MOVIE');
  }

  private loadCopies(item: RentalItem): void {
    this.copiesLoading.set(true);
    this.copiesError.set('');
    this.copyCreateError.set('');

    this.inventoryService
      .listCopiesByItem(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (copies) => {
          this.copies.set(copies);
          this.copyForm.reset({ inventory_code: this.suggestCopyCode(item, this.nextCopyNumber()) });
          this.copiesLoading.set(false);
        },
        error: (error) => {
          this.copiesError.set(mapInventoryError(error));
          this.copiesLoading.set(false);
        },
      });
  }

  private suggestCopyCode(item: RentalItem, copyNumber: number): string {
    const prefix = item.item_type_code === 'MOVIE' ? 'MOV' : item.item_type_code === 'VIDEOGAME' ? 'VID' : 'ITM';
    return `${prefix}-${item.id.toString().padStart(4, '0')}-${copyNumber.toString().padStart(2, '0')}`;
  }

  private configureTypeValidators(type: 'MOVIE' | 'VIDEOGAME'): void {
    const duration = this.createForm.controls.duration_minutes;
    const director = this.createForm.controls.director;
    const originalLanguage = this.createForm.controls.original_language;
    const platform = this.createForm.controls.platform_id;
    const publisher = this.createForm.controls.publisher;

    if (type === 'MOVIE') {
      duration.setValidators([Validators.required, Validators.min(1)]);
      director.setValidators([Validators.required, Validators.maxLength(150)]);
      originalLanguage.setValidators([Validators.required, Validators.maxLength(80)]);
      platform.clearValidators();
      publisher.clearValidators();
    } else {
      duration.clearValidators();
      director.clearValidators();
      originalLanguage.clearValidators();
      platform.setValidators([Validators.required, Validators.min(1)]);
      publisher.setValidators([Validators.required, Validators.maxLength(150)]);
    }

    duration.updateValueAndValidity();
    director.updateValueAndValidity();
    originalLanguage.updateValueAndValidity();
    platform.updateValueAndValidity();
    publisher.updateValueAndValidity();
  }
}

function optional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}
