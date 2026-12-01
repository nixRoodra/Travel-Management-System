import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { KpiCard } from '../../shared/components/kpi-card/kpi-card';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { EmployeeDetailDialog } from './employee-detail-dialog';
import {
  DepartmentOption,
  EmployeeDto,
  RoleDto,
  SEEDED_GRADE_OPTIONS,
  formatGradeLabel,
} from './employees.models';
import { EmployeesService } from './employees.service';

@Component({
  selector: 'app-employees-page',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
    PageHeader,
    KpiCard,
    SkeletonLoader,
    ErrorBanner,
    EmptyState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employees-page.html',
  styleUrl: './employees-page.scss',
})
export class EmployeesPage implements OnInit {
  private readonly employeesService = inject(EmployeesService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginator = viewChild(MatPaginator);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly employees = signal<EmployeeDto[]>([]);
  protected readonly roles = signal<RoleDto[]>([]);
  protected readonly searchTerm = signal('');
  protected readonly roleFilter = signal<string>('ALL');
  protected readonly departmentFilter = signal<number | 'ALL'>('ALL');
  protected readonly gradeFilter = signal<number | 'ALL'>('ALL');
  protected readonly sortState = signal<Sort>({ active: '', direction: '' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly gradeOptions = SEEDED_GRADE_OPTIONS;

  protected readonly knownDepartments = computed<DepartmentOption[]>(() => {
    const map = new Map<number, string>();
    for (const emp of this.employees()) {
      if (!map.has(emp.departmentId)) {
        map.set(emp.departmentId, emp.departmentName);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly managerCount = computed(
    () => this.employees().filter((e) => e.roleName === 'Manager').length,
  );

  private readonly employeeNameById = computed(() => {
    const map = new Map<number, string>();
    for (const emp of this.employees()) {
      map.set(emp.employeeId, emp.fullName);
    }
    return map;
  });

  protected readonly filteredEmployees = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const role = this.roleFilter();
    const departmentId = this.departmentFilter();
    const gradeId = this.gradeFilter();

    return this.employees().filter((emp) => {
      if (role !== 'ALL' && emp.roleName !== role) {
        return false;
      }
      if (departmentId !== 'ALL' && emp.departmentId !== departmentId) {
        return false;
      }
      if (gradeId !== 'ALL' && emp.gradeId !== gradeId) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        emp.fullName.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query) ||
        emp.employeeCode.toLowerCase().includes(query) ||
        emp.departmentName.toLowerCase().includes(query) ||
        emp.designation.toLowerCase().includes(query)
      );
    });
  });

  protected readonly sortedEmployees = computed(() => {
    const items = this.filteredEmployees();
    const { active, direction } = this.sortState();
    if (!active || !direction) {
      return items;
    }

    const factor = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (active) {
        case 'employee':
          return a.fullName.localeCompare(b.fullName) * factor;
        case 'employeeCode':
          return a.employeeCode.localeCompare(b.employeeCode) * factor;
        case 'role':
          return a.roleName.localeCompare(b.roleName) * factor;
        case 'department':
          return a.departmentName.localeCompare(b.departmentName) * factor;
        case 'manager':
          return (
            this.getManagerName(a.managerId).localeCompare(this.getManagerName(b.managerId)) *
            factor
          );
        case 'createdAt':
          return (
            (this.getTimestamp(a.tmsAccountCreatedAt) -
              this.getTimestamp(b.tmsAccountCreatedAt)) *
            factor
          );
        default:
          return 0;
      }
    });
  });

  protected readonly pagedEmployees = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedEmployees().slice(start, start + this.pageSize());
  });

  protected readonly displayedColumns = [
    'employee',
    'employeeCode',
    'role',
    'department',
    'grade',
    'manager',
    'createdAt',
    'actions',
  ];

  ngOnInit(): void {
    this.loadDirectory();
  }

  protected loadDirectory(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      employees: this.employeesService.getAll(),
      roles: this.employeesService.getRoles(),
    })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ employees, roles }) => {
          this.employees.set(employees);
          this.roles.set(roles);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(error, 'Unable to load employee directory.'),
          );
        },
      });
  }

  protected getManagerName(managerId: number | null): string {
    if (managerId === null) {
      return '—';
    }
    return this.employeeNameById().get(managerId) ?? `#${managerId}`;
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.resetPage();
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.resetPage();
  }

  protected onRoleFilterChange(roleName: string): void {
    this.roleFilter.set(roleName);
    this.resetPage();
  }

  protected onDepartmentFilterChange(departmentId: number | 'ALL'): void {
    this.departmentFilter.set(departmentId);
    this.resetPage();
  }

  protected onGradeFilterChange(gradeId: number | 'ALL'): void {
    this.gradeFilter.set(gradeId);
    this.resetPage();
  }

  protected formatGrade(emp: EmployeeDto): string {
    return formatGradeLabel(emp.gradeId, emp.gradeName);
  }

  protected openEmployeeDetails(emp: EmployeeDto): void {
    const ref = this.dialog.open(EmployeeDetailDialog, {
      data: {
        employee: emp,
        managerName: this.getManagerName(emp.managerId),
      },
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result === 'edit') {
          void this.router.navigate(['/admin/employees', emp.employeeId, 'edit']);
        }
      });
  }

  protected onSortChange(sort: Sort): void {
    this.sortState.set(sort);
    this.resetPage();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  private getTimestamp(isoValue: string): number {
    const parsed = Date.parse(isoValue);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private resetPage(): void {
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }
}
