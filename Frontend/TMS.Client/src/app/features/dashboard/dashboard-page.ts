import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, finalize, forkJoin, map, switchMap, tap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { UserRole } from '../../shared/models/role.model';
import { ReimbursementStatus } from '../../shared/models/tms-enums.model';
import { TravelApprovalItemDto } from '../../shared/models/travel-approval.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { EmployeeDto, RoleDto } from '../employees/employees.models';
import { EmployeesService } from '../employees/employees.service';
import { FinanceApprovalsService } from '../finance-approvals/finance-approvals.service';
import { FinanceExpenseClaimQueueDto } from '../finance-expense-reviews/finance-expense-reviews.models';
import { FinanceExpenseReviewsService } from '../finance-expense-reviews/finance-expense-reviews.service';
import { FinanceReimbursementDto } from '../finance-reimbursements/finance-reimbursements.models';
import { FinanceReimbursementsService } from '../finance-reimbursements/finance-reimbursements.service';
import { ManagerApprovalsService } from '../manager-approvals/manager-approvals.service';
import { EmployeeReimbursementDto } from '../reimbursements/reimbursement.models';
import { ReimbursementService } from '../reimbursements/reimbursement.service';
import { TravelRequestDto } from '../travel-requests/travel-request.models';
import { TravelRequestService } from '../travel-requests/travel-request.service';
import { AdminDashboardSection } from './components/admin-dashboard-section/admin-dashboard-section';
import { EmployeeDashboardSection } from './components/employee-dashboard-section/employee-dashboard-section';
import { FinanceDashboardSection } from './components/finance-dashboard-section/finance-dashboard-section';
import { ManagerTeamSection } from './components/manager-team-section/manager-team-section';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
    EmployeeDashboardSection,
    ManagerTeamSection,
    FinanceDashboardSection,
    AdminDashboardSection,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly reloadTrigger$ = new Subject<void>();

  protected readonly user = this.authService.user;
  protected readonly role = this.authService.userRole;

  protected readonly isCompactMobile = toSignal(
    this.breakpointObserver
      .observe('(max-width: 639.98px)')
      .pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showPersonalSection = signal(false);

  protected readonly travelRequests = signal<TravelRequestDto[]>([]);
  protected readonly reimbursements = signal<EmployeeReimbursementDto[]>([]);
  protected readonly managerPendingApprovals = signal<TravelApprovalItemDto[]>([]);
  protected readonly managerHistoryApprovals = signal<TravelApprovalItemDto[]>([]);
  protected readonly financePendingApprovals = signal<TravelApprovalItemDto[]>([]);
  protected readonly financeExpenseReviews = signal<FinanceExpenseClaimQueueDto[]>([]);
  protected readonly financePendingReimbursements = signal<FinanceReimbursementDto[]>([]);
  protected readonly employees = signal<EmployeeDto[]>([]);
  protected readonly roles = signal<RoleDto[]>([]);

  protected readonly pendingReimbursementAmount = computed(() =>
    this.reimbursements()
      .filter((r) => r.status === ReimbursementStatus.PendingPayment)
      .reduce((sum, r) => sum + r.amount, 0),
  );

  protected readonly formatInr = formatInr;

  constructor() {
    this.reloadTrigger$
      .pipe(
        tap(() => {
          this.isLoading.set(true);
          this.errorMessage.set(null);
        }),
        switchMap(() => {
          const currentRole = this.role();
          if (!currentRole) {
            this.isLoading.set(false);
            return EMPTY;
          }

          return this.loadForRole$(currentRole).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load dashboard metrics.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  ngOnInit(): void {
    this.loadDashboard();
  }

  protected loadDashboard(): void {
    this.reloadTrigger$.next();
  }

  protected togglePersonalSection(): void {
    this.showPersonalSection.update((open) => !open);
  }

  private loadForRole$(role: UserRole): Observable<unknown> {
    switch (role) {
      case 'Employee': {
        const travelSvc = this.injector.get(TravelRequestService);
        const reimbSvc = this.injector.get(ReimbursementService);
        return forkJoin({
          requests: travelSvc.getMyRequests(),
          reimbursements: reimbSvc.getMyReimbursements(),
        }).pipe(
          tap(({ requests, reimbursements }) => {
            this.travelRequests.set(requests);
            this.reimbursements.set(reimbursements);
          }),
        );
      }
      case 'Manager': {
        const managerSvc = this.injector.get(ManagerApprovalsService);
        const travelSvc = this.injector.get(TravelRequestService);
        const reimbSvc = this.injector.get(ReimbursementService);
        return forkJoin({
          pendingApprovals: managerSvc.getPending(),
          approvalHistory: managerSvc.getHistory(),
          requests: travelSvc.getMyRequests(),
          reimbursements: reimbSvc.getMyReimbursements(),
        }).pipe(
          tap(({ pendingApprovals, approvalHistory, requests, reimbursements }) => {
            this.managerPendingApprovals.set(pendingApprovals);
            this.managerHistoryApprovals.set(approvalHistory);
            this.travelRequests.set(requests);
            this.reimbursements.set(reimbursements);
          }),
        );
      }
      case 'Finance': {
        const approvalsSvc = this.injector.get(FinanceApprovalsService);
        const reviewsSvc = this.injector.get(FinanceExpenseReviewsService);
        const reimbSvc = this.injector.get(FinanceReimbursementsService);
        return forkJoin({
          pendingApprovals: approvalsSvc.getPending(),
          expenseReviews: reviewsSvc.getSubmittedQueue(),
          pendingReimbursements: reimbSvc.getPending(),
        }).pipe(
          tap(({ pendingApprovals, expenseReviews, pendingReimbursements }) => {
            this.financePendingApprovals.set(pendingApprovals);
            this.financeExpenseReviews.set(expenseReviews);
            this.financePendingReimbursements.set(pendingReimbursements);
          }),
        );
      }
      case 'Admin': {
        const employeesSvc = this.injector.get(EmployeesService);
        return forkJoin({
          employees: employeesSvc.getAll(),
          roles: employeesSvc.getRoles(),
        }).pipe(
          tap(({ employees, roles }) => {
            this.employees.set(employees);
            this.roles.set(roles);
          }),
        );
      }
    }
  }
}
