import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { RentalCreateRequest, RentalDetail, RentalResponse, ReturnRentalItemRequest } from './rental.models';

@Injectable({ providedIn: 'root' })
export class RentalService {
  private readonly http = inject(HttpClient);

  list(params?: { status_code?: string; overdue?: boolean }): Observable<RentalResponse[]> {
    const query: Record<string, string> = {};
    if (params?.status_code) {
      query['status_code'] = params.status_code;
    }
    if (params?.overdue) {
      query['overdue'] = 'true';
    }
    return this.http.get<RentalResponse[]>('/rentals', { params: query });
  }

  get(rentalId: number): Observable<RentalResponse> {
    return this.http.get<RentalResponse>(`/rentals/${rentalId}`);
  }

  details(rentalId: number): Observable<RentalDetail[]> {
    return this.http.get<RentalDetail[]>(`/rentals/${rentalId}/details`);
  }

  create(payload: RentalCreateRequest): Observable<RentalResponse> {
    return this.http.post<RentalResponse>('/rentals', payload);
  }

  returnDetail(rentalDetailId: number, payload: ReturnRentalItemRequest): Observable<RentalDetail> {
    return this.http.post<RentalDetail>(`/rentals/details/${rentalDetailId}/return`, payload);
  }
}

export function mapRentalError(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 403) {
    return 'No tenés permisos para operar rentas.';
  }

  if (error instanceof HttpErrorResponse && error.status === 409) {
    return 'La renta o alguna copia ya no está disponible para esta operación.';
  }

  if (error instanceof HttpErrorResponse && error.status === 422) {
    return 'Revisá la fecha, las copias seleccionadas y los datos cargados.';
  }

  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No se pudo conectar con el sistema.';
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}
