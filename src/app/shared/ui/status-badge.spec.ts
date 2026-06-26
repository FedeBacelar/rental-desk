import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { StatusBadgeComponent } from './primitives';

@Component({
  imports: [StatusBadgeComponent],
  template: `<ui-status-badge status="development" />`,
})
class HostComponent {}

describe('StatusBadgeComponent', () => {
  it('renders development status in Spanish', async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('En desarrollo');
  });
});
