import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { UnderDevelopmentPage } from './under-development-page';

@Component({
  imports: [UnderDevelopmentPage],
  template: `<app-under-development-page />`,
})
class HostComponent {}

describe('UnderDevelopmentPage', () => {
  it('shows route metadata as a product placeholder', async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                title: 'Clientes',
                description: 'Gestión de clientes',
                requiredPermissions: ['customers:read'],
                stage: 1,
                implemented: false,
                showInSidebar: true,
              },
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Clientes');
    expect(fixture.nativeElement.textContent).toContain('todavía no está disponible');
  });
});
