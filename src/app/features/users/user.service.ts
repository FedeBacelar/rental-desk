import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { UserCreateRequest, UserResponse, UserRoleUpdateRequest, UserStatusUpdateRequest } from './user.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  list(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>('/users');
  }

  create(payload: UserCreateRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>('/users', payload);
  }

  updateRole(userId: number, payload: UserRoleUpdateRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`/users/${userId}/role`, payload);
  }

  updateStatus(userId: number, payload: UserStatusUpdateRequest): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`/users/${userId}/status`, payload);
  }
}

export function mapUserError(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 403) {
    return 'No tenés permisos para administrar usuarios.';
  }

  if (error instanceof HttpErrorResponse && error.status === 409) {
    return 'Ya existe un usuario con esos datos.';
  }

  if (error instanceof HttpErrorResponse && error.status === 422) {
    return 'Revisá los datos del usuario.';
  }

  if (error instanceof HttpErrorResponse && error.status === 0) {
    return 'No se pudo conectar con el sistema.';
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}
