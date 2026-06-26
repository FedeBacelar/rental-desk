import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';

import { appConfigValues } from '../../core/config/app-config';
import { CatalogOption, MovieCreateRequest, RentalCopy, RentalCopyCreateRequest, RentalItem, VideogameCreateRequest } from './inventory.models';

export interface RentalCopyWithItem extends RentalCopy {
  item: RentalItem;
}

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);

  listItems(): Observable<RentalItem[]> {
    return this.http.get<RentalItem[]>('/inventory/items');
  }

  listCopiesByItem(itemId: number): Observable<RentalCopy[]> {
    return this.http.get<RentalCopy[]>(`/inventory/items/${itemId}/copies`);
  }

  listAllCopiesWithItems(): Observable<RentalCopyWithItem[]> {
    return this.listItems().pipe(
      switchMap((items) => {
        if (!items.length) {
          return of([]);
        }

        return forkJoin(
          items.map((item) =>
            this.listCopiesByItem(item.id).pipe(map((copies) => copies.map((copy) => ({ ...copy, item })))),
          ),
        ).pipe(map((groups) => groups.flat()));
      }),
    );
  }

  listAvailableCopies(): Observable<RentalCopy[]> {
    return this.http.get<RentalCopy[]>('/inventory/copies/available');
  }

  createCopy(payload: RentalCopyCreateRequest): Observable<RentalCopy> {
    return this.http.post<RentalCopy>('/inventory/copies', payload);
  }

  listGenres(): Observable<CatalogOption[]> {
    return this.http.get<CatalogOption[]>('/catalogs/genres');
  }

  listPlatforms(): Observable<CatalogOption[]> {
    return this.http.get<CatalogOption[]>('/catalogs/platforms');
  }

  createMovie(payload: MovieCreateRequest): Observable<unknown> {
    return this.http.post('/inventory/movies', payload);
  }

  createVideogame(payload: VideogameCreateRequest): Observable<unknown> {
    return this.http.post('/inventory/videogames', payload);
  }

  coverUrl(itemId: number): string {
    return `${appConfigValues.apiBaseUrl}/inventory/items/${itemId}/cover`;
  }
}

export function mapInventoryError(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 403) {
    return 'No tenés permisos para administrar inventario.';
  }

  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No se pudo conectar con el sistema.';
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}
