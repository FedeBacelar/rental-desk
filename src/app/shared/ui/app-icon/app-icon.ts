import { Component, computed, input } from '@angular/core';
import {
  LucideArchive,
  LucideBoxes,
  LucideChartNoAxesColumn,
  LucideCircleAlert,
  LucideClock,
  LucideContactRound,
  LucideEye,
  LucideEyeOff,
  LucideGamepad2,
  LucideHouse,
  LucideLogOut,
  LucideMenu,
  LucideMoon,
  LucidePackageCheck,
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
  LucideMail,
  LucideMapPin,
  LucidePlus,
  LucidePhone,
  LucideRotateCcw,
  LucideSearch,
  LucideSettings,
  LucideShieldAlert,
  LucideSun,
  LucideUserRound,
  LucideUsersRound,
  LucideX,
} from '@lucide/angular';

@Component({
  selector: 'app-icon',
  imports: [
    LucideArchive,
    LucideBoxes,
    LucideChartNoAxesColumn,
    LucideCircleAlert,
    LucideClock,
    LucideContactRound,
    LucideEye,
    LucideEyeOff,
    LucideGamepad2,
    LucideHouse,
    LucideLogOut,
    LucideMenu,
    LucideMoon,
    LucidePackageCheck,
    LucidePanelLeftClose,
    LucidePanelLeftOpen,
    LucideMail,
    LucideMapPin,
    LucidePlus,
    LucidePhone,
    LucideRotateCcw,
    LucideSearch,
    LucideSettings,
    LucideShieldAlert,
    LucideSun,
    LucideUserRound,
    LucideUsersRound,
    LucideX,
  ],
  template: `
    @switch (resolvedName()) {
      @case ('dashboard') { <svg lucideHouse [size]="size()" aria-hidden="true"></svg> }
      @case ('rentals') { <svg lucideArchive [size]="size()" aria-hidden="true"></svg> }
      @case ('new-rental') { <svg lucidePlus [size]="size()" aria-hidden="true"></svg> }
      @case ('returns') { <svg lucideRotateCcw [size]="size()" aria-hidden="true"></svg> }
      @case ('overdue') { <svg lucideClock [size]="size()" aria-hidden="true"></svg> }
      @case ('customers') { <svg lucideUsersRound [size]="size()" aria-hidden="true"></svg> }
      @case ('document') { <svg lucideContactRound [size]="size()" aria-hidden="true"></svg> }
      @case ('email') { <svg lucideMail [size]="size()" aria-hidden="true"></svg> }
      @case ('phone') { <svg lucidePhone [size]="size()" aria-hidden="true"></svg> }
      @case ('address') { <svg lucideMapPin [size]="size()" aria-hidden="true"></svg> }
      @case ('catalogs') { <svg lucideGamepad2 [size]="size()" aria-hidden="true"></svg> }
      @case ('inventory') { <svg lucideBoxes [size]="size()" aria-hidden="true"></svg> }
      @case ('copies') { <svg lucidePackageCheck [size]="size()" aria-hidden="true"></svg> }
      @case ('users') { <svg lucideUserRound [size]="size()" aria-hidden="true"></svg> }
      @case ('reports') { <svg lucideChartNoAxesColumn [size]="size()" aria-hidden="true"></svg> }
      @case ('settings') { <svg lucideSettings [size]="size()" aria-hidden="true"></svg> }
      @case ('logout') { <svg lucideLogOut [size]="size()" aria-hidden="true"></svg> }
      @case ('menu') { <svg lucideMenu [size]="size()" aria-hidden="true"></svg> }
      @case ('close') { <svg lucideX [size]="size()" aria-hidden="true"></svg> }
      @case ('sun') { <svg lucideSun [size]="size()" aria-hidden="true"></svg> }
      @case ('moon') { <svg lucideMoon [size]="size()" aria-hidden="true"></svg> }
      @case ('eye') { <svg lucideEye [size]="size()" aria-hidden="true"></svg> }
      @case ('eye-off') { <svg lucideEyeOff [size]="size()" aria-hidden="true"></svg> }
      @case ('collapse') { <svg lucidePanelLeftClose [size]="size()" aria-hidden="true"></svg> }
      @case ('expand') { <svg lucidePanelLeftOpen [size]="size()" aria-hidden="true"></svg> }
      @case ('denied') { <svg lucideShieldAlert [size]="size()" aria-hidden="true"></svg> }
      @case ('alert') { <svg lucideCircleAlert [size]="size()" aria-hidden="true"></svg> }
      @default { <svg lucideSearch [size]="size()" aria-hidden="true"></svg> }
    }
  `,
})
export class AppIcon {
  readonly name = input.required<string>();
  readonly size = input(18);
  readonly resolvedName = computed(() => this.name());
}
