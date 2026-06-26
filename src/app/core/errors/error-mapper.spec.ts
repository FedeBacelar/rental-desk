import { HttpErrorResponse } from '@angular/common/http';

import { mapApiError, mapLoginError } from './error-mapper';

describe('error mapper', () => {
  it('maps offline API errors', () => {
    expect(mapApiError(new HttpErrorResponse({ status: 0 }))).toBe('No se pudo conectar con la API.');
  });

  it('maps invalid login errors', () => {
    expect(mapLoginError(new HttpErrorResponse({ status: 401 }))).toBe('Usuario o contraseña incorrectos.');
  });
});
