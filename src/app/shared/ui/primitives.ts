import { NgClass } from '@angular/common';
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'ui-button',
  imports: [NgClass],
  template: `
    <button class="btn" [ngClass]="variant()" [type]="type()" [disabled]="disabled() || loading()">
      @if (loading()) { <span class="spinner"></span> }
      <ng-content />
    </button>
  `,
})
export class ButtonComponent {
  readonly variant = input<'primary' | 'secondary' | 'ghost' | 'danger'>('primary');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
}

@Component({
  selector: 'ui-icon-button',
  template: `<button class="icon-btn" [attr.aria-label]="label()" [disabled]="disabled()"><ng-content /></button>`,
})
export class IconButtonComponent {
  readonly label = input.required<string>();
  readonly disabled = input(false);
}

@Component({
  selector: 'ui-card',
  template: `<section class="card"><ng-content /></section>`,
})
export class CardComponent {}

@Component({
  selector: 'ui-badge',
  imports: [NgClass],
  template: `<span class="badge" [ngClass]="tone()"><ng-content /></span>`,
})
export class BadgeComponent {
  readonly tone = input<'neutral' | 'success' | 'warning' | 'danger' | 'info'>('neutral');
}

@Component({
  selector: 'ui-status-badge',
  imports: [BadgeComponent],
  template: `<ui-badge [tone]="tone()">{{ label() }}</ui-badge>`,
})
export class StatusBadgeComponent {
  readonly status = input('pending');
  label(): string {
    const labels: Record<string, string> = {
      open: 'Abierta',
      returned: 'Devuelta',
      overdue: 'Vencida',
      pending: 'Pendiente',
      development: 'En desarrollo',
      active: 'Activo',
      available: 'Disponible',
      rented: 'Alquilada',
      maintenance: 'Mantenimiento',
      damaged: 'Dañada',
      lost: 'Perdida',
      partial: 'Parcial',
      inactive: 'Inactivo',
      blocked: 'Bloqueado',
      cancelled: 'Cancelada',
    };
    return labels[this.status()] ?? this.status();
  }
  tone(): 'neutral' | 'success' | 'warning' | 'danger' | 'info' {
    const tones: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
      open: 'info',
      returned: 'success',
      overdue: 'danger',
      development: 'warning',
      active: 'success',
      available: 'success',
      rented: 'info',
      maintenance: 'warning',
      damaged: 'danger',
      lost: 'danger',
      partial: 'warning',
      inactive: 'neutral',
      blocked: 'danger',
      cancelled: 'neutral',
    };
    return tones[this.status()] ?? 'neutral';
  }
}

@Component({
  selector: 'ui-type-badge',
  imports: [BadgeComponent],
  template: `<ui-badge tone="info">{{ type() }}</ui-badge>`,
})
export class TypeBadgeComponent {
  readonly type = input('Item');
}

@Component({
  selector: 'ui-skeleton',
  template: `<div class="skeleton" [style.width]="width()" [style.height]="height()"></div>`,
})
export class SkeletonComponent {
  readonly width = input('100%');
  readonly height = input('1rem');
}

@Component({
  selector: 'ui-empty-state',
  template: `<div class="state"><strong>{{ title() }}</strong><p>{{ description() }}</p><ng-content /></div>`,
})
export class EmptyStateComponent {
  readonly title = input('Sin datos');
  readonly description = input('Todavía no hay información para mostrar.');
}

@Component({
  selector: 'ui-error-state',
  template: `<div class="state error"><strong>{{ title() }}</strong><p>{{ description() }}</p><ng-content /></div>`,
})
export class ErrorStateComponent {
  readonly title = input('Ocurrió un error');
  readonly description = input('No se pudo cargar la información.');
}

@Component({
  selector: 'ui-table-shell',
  template: `<div class="table-shell"><ng-content /></div>`,
})
export class TableShellComponent {}

@Component({
  selector: 'ui-switch',
  template: `<button class="switch" [class.on]="checked()" (click)="changed.emit(!checked())" type="button"><span></span></button>`,
})
export class SwitchComponent {
  readonly checked = input(false);
  readonly changed = output<boolean>();
}

@Component({
  selector: 'ui-modal',
  template: `
    @if (open()) {
      <div class="modal-backdrop">
        <section class="modal-panel"><ng-content /></section>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly open = input(false);
}

@Component({
  selector: 'ui-confirmation-dialog',
  imports: [ModalComponent, ButtonComponent],
  template: `
    <ui-modal [open]="open()">
      <h2>{{ title() }}</h2>
      <p>{{ description() }}</p>
      <div class="dialog-actions">
        <ui-button variant="secondary" (click)="cancel.emit()">Cancelar</ui-button>
        <ui-button variant="danger" (click)="confirm.emit()">Confirmar</ui-button>
      </div>
    </ui-modal>
  `,
})
export class ConfirmationDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirmar acción');
  readonly description = input('Esta acción requiere confirmación.');
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}

@Component({
  selector: 'ui-drawer',
  template: `<aside class="drawer" [class.open]="open()"><ng-content /></aside>`,
})
export class DrawerComponent {
  readonly open = input(false);
}

@Component({
  selector: 'ui-toast',
  imports: [NgClass],
  template: `<div class="toast" [ngClass]="tone()"><ng-content /></div>`,
})
export class ToastComponent {
  readonly tone = input<'info' | 'success' | 'warning' | 'danger'>('info');
}

@Component({
  selector: 'ui-tabs',
  template: `<div class="tabs"><ng-content /></div>`,
})
export class TabsComponent {}

@Component({
  selector: 'ui-breadcrumb',
  template: `<nav class="breadcrumb"><ng-content /></nav>`,
})
export class BreadcrumbComponent {}

@Component({
  selector: 'ui-tooltip',
  template: `<span class="tooltip" [attr.data-tooltip]="text()"><ng-content /></span>`,
})
export class TooltipComponent {
  readonly text = input.required<string>();
}

@Component({
  selector: 'ui-action-menu',
  template: `<div class="action-menu"><ng-content /></div>`,
})
export class ActionMenuComponent {}

@Component({
  selector: 'ui-item-cover',
  template: `<img class="item-cover" [src]="currentSrc()" [alt]="alt()" (error)="useFallback()" />`,
})
export class ItemCoverComponent {
  readonly src = input<string | null>(null);
  readonly alt = input('Portada');
  protected fallbackActive = false;
  protected readonly fallback = 'assets/images/item-cover-fallback.png';

  currentSrc(): string {
    return this.fallbackActive ? this.fallback : (this.src() ?? this.fallback);
  }

  useFallback(): void {
    this.fallbackActive = true;
  }
}
