import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { KpiCard } from '../../../../shared/components/kpi-card/kpi-card';
import { parseDateOnly } from '../../../../shared/utilities/date.util';
import { EmployeeDto, RoleDto } from '../../../employees/employees.models';

export interface RoleDistributionItem {
  roleName: string;
  count: number;
  percent: number;
  colorVar: string;
}

const CANONICAL_ROLES: readonly { roleName: string; colorVar: string }[] = [
  { roleName: 'Admin', colorVar: 'var(--tms-nav-active-fg)' },
  { roleName: 'Finance', colorVar: 'var(--tms-status-success-fg)' },
  { roleName: 'Manager', colorVar: 'var(--tms-status-completed-fg)' },
  { roleName: 'Employee', colorVar: 'var(--tms-status-draft-fg)' },
];

/**
 * Admin organization overview displaying 4 live KPIs (/admin/employees),
 * workforce role distribution bars, and recently onboarded staff (DASH-04).
 */
@Component({
  selector: 'app-admin-dashboard-section',
  standalone: true,
  imports: [DatePipe, RouterLink, MatButtonModule, MatTableModule, KpiCard, EmptyState],
  templateUrl: './admin-dashboard-section.html',
  styleUrl: './admin-dashboard-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardSection {
  readonly employees = input.required<readonly EmployeeDto[]>();
  readonly roles = input.required<readonly RoleDto[]>();
  readonly isCompact = input<boolean>(false);

  protected readonly staffColumns: readonly string[] = [
    'employee',
    'department',
    'role',
    'onboarded',
  ];

  protected readonly distinctDepartmentCount = computed(
    () => new Set(this.employees().map((e) => e.departmentName).filter(Boolean)).size,
  );

  protected readonly managerCount = computed(
    () => this.employees().filter((e) => e.roleName === 'Manager').length,
  );

  protected readonly managerSharePercent = computed(() => {
    const total = this.employees().length;
    return total === 0 ? 0 : Math.round((this.managerCount() / total) * 100);
  });

  protected readonly roleDistribution = computed<readonly RoleDistributionItem[]>(() => {
    const staff = this.employees();
    const total = staff.length;
    const counts = new Map<string, number>();

    for (const emp of staff) {
      counts.set(emp.roleName, (counts.get(emp.roleName) ?? 0) + 1);
    }

    return CANONICAL_ROLES.map(({ roleName, colorVar }) => {
      const count = counts.get(roleName) ?? 0;
      const percent = total === 0 ? 0 : Math.round((count / total) * 100);
      return { roleName, count, percent, colorVar };
    });
  });

  protected readonly recentEmployees = computed(() =>
    [...this.employees()]
      .sort((a, b) => Date.parse(b.tmsAccountCreatedAt) - Date.parse(a.tmsAccountCreatedAt))
      .slice(0, 5),
  );

  protected formatDate(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }
}
