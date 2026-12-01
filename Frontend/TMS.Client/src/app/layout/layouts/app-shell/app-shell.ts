import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserRole } from '../../../shared/models/role.model';
import { Sidebar } from '../../components/sidebar/sidebar';
import { TopToolbar } from '../../components/top-toolbar/top-toolbar';
import { NAV_SECTIONS } from '../../navigation.config';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [MatSidenavModule, RouterOutlet, Sidebar, TopToolbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell implements OnInit {
  readonly autoCollapseDelayMs = input<number>(2500);

  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly sidenav = viewChild(MatSidenav);
  private autoCollapseTimer: ReturnType<typeof setTimeout> | null = null;
  private isSidenavHovered = false;
  private hasManualToggle = false;

  protected readonly navSections = NAV_SECTIONS;

  protected readonly userName = computed(() => this.authService.user()?.fullName ?? 'User');
  protected readonly userEmail = computed(() => this.authService.user()?.email ?? '');
  protected readonly userRole = computed<UserRole>(
    () => this.authService.user()?.role ?? 'Employee',
  );

  protected readonly isHandset = toSignal(
    this.breakpointObserver
      .observe('(max-width: 959.98px)')
      .pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  protected readonly desktopNavCollapsed = signal(false);
  protected readonly desktopNavHoverExpanded = signal(false);

  protected readonly isDesktopSidebarCollapsed = computed(
    () => !this.isHandset() && this.desktopNavCollapsed() && !this.desktopNavHoverExpanded(),
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.clearAutoCollapseTimer());
  }

  ngOnInit(): void {
    this.scheduleAutoCollapse();
  }

  protected onMenuToggle(): void {
    if (this.isHandset()) {
      this.sidenav()?.toggle();
      return;
    }
    this.hasManualToggle = true;
    this.clearAutoCollapseTimer();
    this.desktopNavHoverExpanded.set(false);
    this.desktopNavCollapsed.update((collapsed) => !collapsed);
  }

  protected onSidenavMouseEnter(): void {
    this.isSidenavHovered = true;
    this.clearAutoCollapseTimer();
    if (!this.isHandset() && this.desktopNavCollapsed()) {
      this.desktopNavHoverExpanded.set(true);
    }
  }

  protected onSidenavMouseLeave(): void {
    this.isSidenavHovered = false;
    if (this.desktopNavHoverExpanded()) {
      this.desktopNavHoverExpanded.set(false);
      return;
    }
    if (!this.isHandset() && !this.hasManualToggle && !this.desktopNavCollapsed()) {
      this.scheduleAutoCollapse();
    }
  }

  private scheduleAutoCollapse(): void {
    this.clearAutoCollapseTimer();
    if (this.hasManualToggle) {
      return;
    }
    this.autoCollapseTimer = setTimeout(() => {
      this.autoCollapseTimer = null;
      if (!this.isHandset() && !this.isSidenavHovered && !this.hasManualToggle) {
        this.desktopNavCollapsed.set(true);
        this.cdr.markForCheck();
      }
    }, this.autoCollapseDelayMs());
  }

  private clearAutoCollapseTimer(): void {
    if (this.autoCollapseTimer !== null) {
      clearTimeout(this.autoCollapseTimer);
      this.autoCollapseTimer = null;
    }
  }

  protected onNavItemSelected(): void {
    if (this.isHandset()) {
      this.sidenav()?.close();
    }
  }

  protected onLogout(): void {
    this.authService
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.notifications.info('You have been signed out.');
      });
  }
}
