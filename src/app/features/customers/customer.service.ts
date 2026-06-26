import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Customer, CustomerCreateRequest } from './customer.models';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);

  listActive(): Observable<Customer[]> {
    return this.http.get<Customer[]>('/customers/active');
  }

  search(query: string): Observable<Customer[]> {
    return this.http.get<Customer[]>('/customers/search', { params: { query } });
  }

  create(payload: CustomerCreateRequest): Observable<Customer> {
    return this.http.post<Customer>('/customers', payload);
  }
}

export function mapCustomerError(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 409) {
    return 'Ya existe un cliente con ese documento.';
  }

  if (error instanceof HttpErrorResponse && error.status === 403) {
    return 'No tenés permisos para administrar clientes.';
  }

  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No se pudo conectar con la API.';
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}
