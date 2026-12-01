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
import { EMPTY, filter, finalize, switchMap } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { KpiCard } from '../../shared/components/kpi-card/kpi-card';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import {
  TRAVEL_POLICY_TYPE_OPTIONS,
  TravelPolicyType,
  formatFlightClass,
  formatTrainClass,
  formatTravelPolicyType,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { SEEDED_GRADE_OPTIONS } from '../employees/employees.models';
import { TravelPolicyDto, formatPolicyGrade } from './travel-policies.models';
import { TravelPolicyDetailDialog } from './travel-policy-detail-dialog';
import { TravelPolicyService } from './travel-policy.service';

export type PolicyStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

@Component({
  selector: 'app-travel-policies-page',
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
  templateUrl: './travel-policies-page.html',
  styleUrl: './travel-policies-page.scss',
})
export class TravelPoliciesPage implements OnInit {
  private readonly policyService = inject(TravelPolicyService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly paginator = viewChild(MatPaginator);

  protected readonly isLoading = signal(false);
  protected readonly togglingPolicyId = signal<number | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly actionErrorMessage = signal<string | null>(null);
  protected readonly policies = signal<TravelPolicyDto[]>([]);

  protected readonly searchTerm = signal('');
  protected readonly policyTypeFilter = signal<TravelPolicyType | 'ALL'>('ALL');
  protected readonly gradeFilter = signal<number | 'ALL' | 'GLOBAL'>('ALL');
  protected readonly statusFilter = signal<PolicyStatusFilter>('ALL');
  protected readonly sortState = signal<Sort>({ active: '', direction: '' });
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  protected readonly policyTypeOptions = TRAVEL_POLICY_TYPE_OPTIONS;
  protected readonly gradeOptions = SEEDED_GRADE_OPTIONS;

  protected readonly activeCount = computed(
    () => this.policies().filter((p) => p.isActive).length,
  );

  protected readonly inactiveCount = computed(
    () => this.policies().filter((p) => !p.isActive).length,
  );

  protected readonly globalCount = computed(
    () => this.policies().filter((p) => p.gradeId === null).length,
  );

  protected readonly filteredPolicies = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const typeFilter = this.policyTypeFilter();
    const grade = this.gradeFilter();
    const status = this.statusFilter();

    return this.policies().filter((policy) => {
      if (typeFilter !== 'ALL' && policy.policyType !== typeFilter) {
        return false;
      }
      if (grade === 'GLOBAL' && policy.gradeId !== null) {
        return false;
      }
      if (typeof grade === 'number' && policy.gradeId !== grade) {
        return false;
      }
      if (status === 'ACTIVE' && !policy.isActive) {
        return false;
      }
      if (status === 'INACTIVE' && policy.isActive) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        policy.name.toLowerCase().includes(query) ||
        policy.description.toLowerCase().includes(query)
      );
    });
  });

  protected readonly sortedPolicies = computed(() => {
    const items = this.filteredPolicies();
    const { active, direction } = this.sortState();
    if (!active || !direction) {
      return items;
    }

    const factor = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      switch (active) {
        case 'name':
          return a.name.localeCompare(b.name) * factor;
        case 'policyType':
          return this.formatType(a.policyType).localeCompare(this.formatType(b.policyType)) * factor;
        case 'grade':
          return this.formatGrade(a).localeCompare(this.formatGrade(b)) * factor;
        case 'effectiveFrom':
          return (Date.parse(a.effectiveFromUtc) - Date.parse(b.effectiveFromUtc)) * factor;
        case 'status':
          return (Number(a.isActive) - Number(b.isActive)) * factor;
        default:
          return 0;
      }
    });
  });

  protected readonly pagedPolicies = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.sortedPolicies().slice(start, start + this.pageSize());
  });

  protected readonly displayedColumns = [
    'name',
    'policyType',
    'grade',
    'configValue',
    'effectiveFrom',
    'effectiveUntil',
    'status',
    'actions',
  ];

  ngOnInit(): void {
    this.loadPolicies();
  }

  protected loadPolicies(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.policyService
      .getAll()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (policies) => {
          this.policies.set(policies);
        },
        error: (error: unknown) => {
          this.errorMessage.set(extractApiErrorMessage(error, 'Unable to load travel policies.'));
        },
      });
  }

  protected formatType(type: TravelPolicyType): string {
    return formatTravelPolicyType(type);
  }

  protected formatGrade(policy: TravelPolicyDto): string {
    return formatPolicyGrade(policy.gradeId, policy.gradeName);
  }

  protected formatConfigValue(policy: TravelPolicyDto): string {
    switch (policy.policyType) {
      case TravelPolicyType.MaxEstimatedCost:
        return policy.numericValue != null ? formatInr(policy.numericValue) : '—';
      case TravelPolicyType.AllowedFlightClass:
        return formatFlightClass(policy.flightClass);
      case TravelPolicyType.AllowedTrainClass:
        return formatTrainClass(policy.trainClass);
      default:
        return '—';
    }
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.resetPage();
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.resetPage();
  }

  protected onPolicyTypeFilterChange(value: TravelPolicyType | 'ALL'): void {
    this.policyTypeFilter.set(value);
    this.resetPage();
  }

  protected onGradeFilterChange(value: number | 'ALL' | 'GLOBAL'): void {
    this.gradeFilter.set(value);
    this.resetPage();
  }

  protected onStatusFilterChange(value: PolicyStatusFilter): void {
    this.statusFilter.set(value);
    this.resetPage();
  }

  protected onSortChange(sort: Sort): void {
    this.sortState.set(sort);
    this.resetPage();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  protected openDetails(policy: TravelPolicyDto): void {
    const ref = this.dialog.open(TravelPolicyDetailDialog, {
      data: policy,
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result === 'edit') {
          void this.router.navigate(['/admin/travel-policies', policy.id, 'edit']);
        }
      });
  }

  protected togglePolicyStatus(policy: TravelPolicyDto): void {
    this.actionErrorMessage.set(null);

    if (policy.isActive) {
      const ref = this.dialog.open(ConfirmDialog, {
        data: {
          title: 'Deactivate Travel Policy?',
          subtitle: policy.name,
          message:
            'This policy will no longer apply to future travel request evaluations. Existing historical records remain preserved.',
          confirmLabel: 'Deactivate Policy',
          cancelLabel: 'Keep Active',
          confirmColor: 'warn',
          icon: 'pause_circle',
        },
        autoFocus: false,
      });

      ref
        .afterClosed()
        .pipe(
          filter((confirmed): confirmed is true => confirmed === true),
          switchMap(() => {
            this.togglingPolicyId.set(policy.id);
            return this.policyService.updateStatus(policy.id, false).pipe(
              finalize(() => this.togglingPolicyId.set(null)),
            );
          }),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe({
          next: (updated) => {
            this.replacePolicy(updated);
            this.notifications.success(`Deactivated policy "${updated.name}".`);
          },
          error: (error: unknown) => {
            const msg = extractApiErrorMessage(error, 'Failed to deactivate travel policy.');
            this.actionErrorMessage.set(msg);
            this.notifications.error(msg);
          },
        });
      return;
    }

    this.togglingPolicyId.set(policy.id);
    this.policyService
      .updateStatus(policy.id, true)
      .pipe(
        finalize(() => this.togglingPolicyId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.replacePolicy(updated);
          this.notifications.success(`Activated policy "${updated.name}".`);
        },
        error: (error: unknown) => {
          const msg = extractApiErrorMessage(error, 'Unable to activate travel policy.');
          this.actionErrorMessage.set(msg);
          this.notifications.error(msg);
        },
      });
  }

  private replacePolicy(updated: TravelPolicyDto): void {
    this.policies.update((items) => items.map((p) => (p.id === updated.id ? updated : p)));
  }

  private resetPage(): void {
    this.pageIndex.set(0);
    this.paginator()?.firstPage();
  }
}
