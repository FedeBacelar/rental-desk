import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from '../header/header';
import { MobileNav } from '../mobile-nav/mobile-nav';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-shell',
  imports: [Header, MobileNav, RouterOutlet, Sidebar],
  template: `
    <div class="app-layout">
      <app-sidebar [collapsed]="sidebarCollapsed()" (toggle)="sidebarCollapsed.update((value) => !value)" />
      <div class="workspace">
        <app-mobile-nav />
        <app-header />
        <main class="content-area">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppShell {
  protected readonly sidebarCollapsed = signal(false);
}
