import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavSection } from '../../../shared/models/navigation.model';
import { UserRole } from '../../../shared/models/role.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatListModule, MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  readonly sections = input.required<readonly NavSection[]>();
  readonly currentRole = input.required<UserRole>();
  readonly userName = input<string>('');
  readonly collapsed = input<boolean>(false);
  readonly itemSelected = output<void>();
  readonly logout = output<void>();

  protected readonly visibleSections = computed(() => {
    const role = this.currentRole();
    return this.sections()
      .map((section) => ({
        title: section.title,
        items: section.items.filter((item) => item.roles.includes(role)),
      }))
      .filter((section) => section.items.length > 0);
  });

  protected readonly userInitials = computed(() => {
    const name = this.userName().trim();
    if (!name) {
      return this.currentRole().charAt(0).toUpperCase();
    }
    const parts = name.split(/\s+/).filter(Boolean);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  });

  protected onNavigate(): void {
    this.itemSelected.emit();
  }

  protected onLogout(): void {
    this.logout.emit();
  }
}
