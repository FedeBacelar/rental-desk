import { HttpErrorResponse } from '@angular/common/http';

export function mapApiError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No se pudo completar la operación. Intentá nuevamente.';
  }

  if (error.status === 0) {
    return 'No se pudo conectar con la API.';
  }

  if (error.status === 401) {
    return 'Tu sesión expiró. Volvé a iniciar sesión.';
  }

  if (error.status === 403) {
    return 'No tenés permisos para realizar esta acción.';
  }

  if (error.status === 400 || error.status === 422) {
    return error.error?.message ?? 'Usuario o contraseña incorrectos.';
  }

  return 'No se pudo completar la operación. Intentá nuevamente.';
}

export function mapLoginError(error: unknown): string {
  if (error instanceof HttpErrorResponse && (error.status === 400 || error.status === 401 || error.status === 422)) {
    return 'Usuario o contraseña incorrectos.';
  }

  return mapApiError(error);
}
