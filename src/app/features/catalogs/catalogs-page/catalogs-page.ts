import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { AppIcon } from '../../../shared/ui/app-icon/app-icon';
import { CardComponent, EmptyStateComponent, ErrorStateComponent, SkeletonComponent, StatusBadgeComponent } from '../../../shared/ui/primitives';
import { CatalogOption } from '../../inventory/inventory.models';
import { InventoryService, mapInventoryError } from '../../inventory/inventory.service';

type CatalogTab = 'genres' | 'platforms';

@Component({
  selector: 'app-catalogs-page',
  imports: [AppIcon, CardComponent, EmptyStateComponent, ErrorStateComponent, ReactiveFormsModule, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="catalogs-page">
      <ui-card class="inventory-toolbar-card">
        <div class="catalogs-toolbar">
          <label class="search-field">
            Buscar catálogo
            <span>
              <app-icon name="search" />
              <input [formControl]="searchControl" placeholder="Nombre o código" />
            </span>
          </label>

          <div class="type-switch catalog-tabs">
            <button type="button" [class.active]="tab() === 'genres'" (click)="setTab('genres')">
              Géneros
            </button>
            <button type="button" [class.active]="tab() === 'platforms'" (click)="setTab('platforms')">
              Plataformas
            </button>
          </div>
        </div>
      </ui-card>

      @if (error()) {
        <ui-error-state title="No se pudieron cargar los catálogos" [description]="error()" />
      } @else if (loading()) {
        <div class="customer-skeletons">
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
          <ui-skeleton height="4.5rem" />
        </div>
      } @else {
        <div class="overdue-summary-grid">
          <ui-card>
            <span>Géneros</span>
            <strong>{{ genres().length }}</strong>
          </ui-card>
          <ui-card>
            <span>Plataformas</span>
            <strong>{{ platforms().length }}</strong>
          </ui-card>
          <ui-card>
            <span>Activos</span>
            <strong>{{ activeCount() }}</strong>
          </ui-card>
        </div>

        @if (!filteredOptions().length) {
          <ui-empty-state title="No hay resultados" description="No encontramos opciones con esa búsqueda." />
        } @else {
          <ui-card class="rental-table-card">
            <div class="rental-table catalogs-table">
              <div class="rental-row catalog-row rental-row-head">
                <span>Nombre</span>
                <span>Código</span>
                <span>Estado</span>
              </div>
              @for (option of filteredOptions(); track option.id) {
                <div class="rental-row catalog-row">
                  <strong>{{ option.name }}</strong>
                  <span>{{ option.code }}</span>
                  <ui-status-badge [status]="option.is_active ? 'active' : 'cancelled'" />
                </div>
              }
            </div>
          </ui-card>
        }
      }
    </div>
  `,
})
export class CatalogsPage {
  private readonly inventoryService = inject(InventoryService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly genres = signal<CatalogOption[]>([]);
  protected readonly platforms = signal<CatalogOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly tab = signal<CatalogTab>('genres');
  protected readonly query = signal('');
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly currentOptions = computed(() => (this.tab() === 'genres' ? this.genres() : this.platforms()));
  protected readonly filteredOptions = computed(() => {
    const query = this.query().toLowerCase();
    return this.currentOptions()
      .filter((option) => {
        const haystack = `${option.name} ${option.code}`.toLowerCase();
        return !query || haystack.includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  protected readonly activeCount = computed(() =>
    [...this.genres(), ...this.platforms()].filter((option) => option.is_active).length,
  );

  constructor() {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.query.set(value.trim()));
    this.load();
  }

  setTab(tab: CatalogTab): void {
    this.tab.set(tab);
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      genres: this.inventoryService.listGenres(),
      platforms: this.inventoryService.listPlatforms(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ genres, platforms }) => {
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
}
