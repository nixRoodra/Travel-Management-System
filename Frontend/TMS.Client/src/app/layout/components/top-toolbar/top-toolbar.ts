import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { ThemeAccent, ThemeService } from '../../../core/services/theme.service';
import { UserRole } from '../../../shared/models/role.model';
import { resolveRouteOrientation } from '../../navigation.config';

@Component({
  selector: 'app-top-toolbar',
  standalone: true,
  imports: [
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './top-toolbar.html',
  styleUrl: './top-toolbar.scss',
})
export class TopToolbar {
  private readonly router = inject(Router);
  protected readonly themeService = inject(ThemeService);

  protected readonly accentOptions: ReadonlyArray<{ id: ThemeAccent; label: string; color: string }> =
    [
      { id: 'teal', label: 'Teal', color: '#0d9488' },
      { id: 'blue', label: 'Blue', color: '#2563eb' },
      { id: 'orange', label: 'Orange', color: '#ea580c' },
    ];

  readonly isHandset = input<boolean>(false);
  readonly userName = input.required<string>();
  readonly userEmail = input<string>('');
  readonly userRole = input.required<UserRole>();

  readonly menuToggle = output<void>();
  readonly logout = output<void>();

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      takeUntilDestroyed(),
    ),
    { initialValue: this.router.url },
  );

  protected readonly orientation = computed(() =>
    resolveRouteOrientation(this.currentUrl(), this.userRole()),
  );

  protected readonly initials = computed(() => {
    const parts = this.userName().trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });
}
