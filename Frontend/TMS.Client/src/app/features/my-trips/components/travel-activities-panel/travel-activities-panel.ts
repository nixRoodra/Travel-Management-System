import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  combineLatest,
  filter,
  finalize,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { ErrorBanner } from '../../../../shared/components/error-banner/error-banner';
import { KpiCard } from '../../../../shared/components/kpi-card/kpi-card';
import { SkeletonLoader } from '../../../../shared/components/skeleton-loader/skeleton-loader';
import {
  ExpenseCategory,
  ExpenseClaimStatus,
  TravelRequestStatus,
  formatExpenseCategory,
} from '../../../../shared/models/tms-enums.model';
import { formatInr } from '../../../../shared/utilities/currency.util';
import { parseDateOnly, toDateOnlyString } from '../../../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../../../shared/utilities/http-error.util';
import { ExpenseItemDialog } from '../../../expense-claims/components/expense-item-dialog/expense-item-dialog';
import {
  ExpenseItemDto,
  ExpenseItemUpsertPayload,
} from '../../../expense-claims/expense-claim.models';
import { ExpenseClaimService } from '../../../expense-claims/expense-claim.service';
import { TravelActivityDto } from '../../travel-activity.models';
import { TravelActivityService } from '../../travel-activity.service';
import { TravelActivityDetailDialog } from '../travel-activity-detail-dialog/travel-activity-detail-dialog';
import {
  TravelActivityDialog,
  TravelActivityDialogResult,
} from '../travel-activity-dialog/travel-activity-dialog';

export interface ItineraryDayGroup {
  dateKey: string;
  dayNumber: number;
  activities: TravelActivityDto[];
}

const MS_PER_DAY = 86_400_000;

@Component({
  selector: 'app-travel-activities-panel',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatTooltipModule,
    EmptyState,
    ErrorBanner,
    KpiCard,
    SkeletonLoader,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './travel-activities-panel.html',
  styleUrl: './travel-activities-panel.scss',
})
export class TravelActivitiesPanel {
  private readonly activityService = inject(TravelActivityService);
  private readonly expenseClaimService = inject(ExpenseClaimService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reloadTrigger$ = new Subject<void>();

  readonly travelRequestId = input.required<number>();
  readonly tripStatus = input.required<TravelRequestStatus>();
  readonly departureDate = input.required<string>();
  readonly returnDate = input.required<string>();
  readonly expenseItems = input<readonly ExpenseItemDto[]>([]);
  readonly claimStatus = input<ExpenseClaimStatus | null>(null);
  readonly refreshVersion = input<number>(0);

  readonly activitiesChanged = output<readonly TravelActivityDto[]>();
  readonly activityDeleted = output<number>();
  readonly expenseChanged = output<void>();

  protected readonly isLoading = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly activities = signal<TravelActivityDto[]>([]);
  protected readonly viewMode = signal<'timeline' | 'list'>('timeline');

  protected readonly formatInr = formatInr;
  protected readonly formatCategory = formatExpenseCategory;

  protected readonly canManageActivities = computed(() => {
    if (this.tripStatus() !== TravelRequestStatus.Approved) {
      return false;
    }
    const today = toDateOnlyString(new Date());
    return today <= this.returnDate();
  });

  protected readonly canManageExpense = computed(() => {
    if (this.tripStatus() !== TravelRequestStatus.Approved) {
      return false;
    }
    const status = this.claimStatus();
    return (
      status === null ||
      status === ExpenseClaimStatus.Draft ||
      status === ExpenseClaimStatus.ResubmissionRequested
    );
  });

  protected readonly sortedActivities = computed(() =>
    [...this.activities()].sort(
      (a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime),
    ),
  );

  protected readonly timelineDays = computed<ItineraryDayGroup[]>(() => {
    const dep = parseDateOnly(this.departureDate());
    const depUtc = dep
      ? Date.UTC(dep.getFullYear(), dep.getMonth(), dep.getDate())
      : null;

    const groups = new Map<string, TravelActivityDto[]>();
    for (const act of this.sortedActivities()) {
      const dateKey = act.startDateTime.slice(0, 10);
      const list = groups.get(dateKey) ?? [];
      list.push(act);
      groups.set(dateKey, list);
    }

    let fallbackIndex = 0;
    return Array.from(groups.entries()).map(([dateKey, items]) => {
      fallbackIndex += 1;
      const parsed = parseDateOnly(dateKey);
      let dayNumber = fallbackIndex;
      if (depUtc !== null && parsed) {
        const curUtc = Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
        dayNumber = Math.max(1, Math.round((curUtc - depUtc) / MS_PER_DAY) + 1);
      }
      return { dateKey, dayNumber, activities: items };
    });
  });

  protected readonly standaloneExpenses = computed(() =>
    this.expenseItems().filter((item) => item.travelActivityId == null),
  );

  protected readonly linkedSpend = computed(() =>
    this.expenseItems()
      .filter((item) => item.travelActivityId != null)
      .reduce((sum, item) => sum + item.amount, 0),
  );

  protected readonly standaloneSpend = computed(() =>
    this.standaloneExpenses().reduce((sum, item) => sum + item.amount, 0),
  );

  protected readonly totalSpend = computed(
    () => this.linkedSpend() + this.standaloneSpend(),
  );

  private readonly expenseById = computed(() => {
    const mapById = new Map<number, ExpenseItemDto>();
    for (const item of this.expenseItems()) {
      mapById.set(item.id, item);
    }
    return mapById;
  });

  constructor() {
    combineLatest([
      toObservable(this.travelRequestId),
      toObservable(this.refreshVersion),
      this.reloadTrigger$.pipe(startWith(undefined)),
    ])
      .pipe(
        switchMap(([tripId]) => {
          this.isLoading.set(true);
          this.errorMessage.set(null);
          return this.activityService.getForTrip(tripId).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load trip activities.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((activities) => {
        this.setActivities(activities);
      });
  }

  protected reload(): void {
    this.reloadTrigger$.next();
  }

  protected formatDateOnly(value: string): Date | string {
    return parseDateOnly(value) ?? value;
  }

  protected formatDuration(startIso: string, endIso: string): string {
    const diffMs = Date.parse(endIso) - Date.parse(startIso);
    if (!Number.isFinite(diffMs) || diffMs <= 0) {
      return '—';
    }
    const totalMinutes = Math.round(diffMs / 60_000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) {
      return `${minutes}m`;
    }
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  }

  protected getLinkedExpense(activity: TravelActivityDto): ExpenseItemDto | null {
    if (activity.expenseItemId === null) {
      return null;
    }
    return this.expenseById().get(activity.expenseItemId) ?? null;
  }

  protected openAddActivity(): void {
    const ref = this.dialog.open(TravelActivityDialog, {
      data: {
        mode: 'add',
        canManageExpense: this.canManageExpense(),
        minDate: this.departureDate(),
        maxDate: this.returnDate(),
      },
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(
        filter((result): result is TravelActivityDialogResult => result !== undefined),
        switchMap((result) => {
          this.isBusy.set(true);
          return this.activityService.create(this.travelRequestId(), result.activity).pipe(
            switchMap((created) => {
              if (!result.expense.enabled) {
                return of({ activity: created, expenseSynced: false });
              }
              return this.ensureDraftClaim$().pipe(
                switchMap(() =>
                  this.expenseClaimService.addItem(this.travelRequestId(), {
                    expenseDate: result.expense.expenseDate,
                    description: result.expense.description,
                    amount: result.expense.amount,
                    category: result.expense.category,
                    travelActivityId: created.id,
                  }),
                ),
                map((item) => ({
                  activity: { ...created, expenseItemId: item.id },
                  expenseSynced: true,
                })),
              );
            }),
            finalize(() => this.isBusy.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ activity, expenseSynced }) => {
          this.setActivities([...this.activities(), activity]);
          if (expenseSynced) {
            this.expenseChanged.emit();
          }
          this.notifications.success(
            expenseSynced
              ? `Added activity "${activity.title}" with associated expense.`
              : `Added activity "${activity.title}".`,
          );
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Unable to add trip activity.'),
          );
        },
      });
  }

  protected openAddStandaloneExpense(): void {
    const ref = this.dialog.open(ExpenseItemDialog, {
      width: '440px',
      maxWidth: '92vw',
      data: {
        mode: 'add',
        minDate: this.departureDate(),
        maxDate: this.returnDate(),
        activities: this.activities(),
      },
    });

    ref
      .afterClosed()
      .pipe(
        filter((payload): payload is ExpenseItemUpsertPayload => payload !== undefined),
        switchMap((payload) => {
          this.isBusy.set(true);
          return this.ensureDraftClaim$().pipe(
            switchMap(() => this.expenseClaimService.addItem(this.travelRequestId(), payload)),
            finalize(() => this.isBusy.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (createdItem) => {
          if (createdItem.travelActivityId != null) {
            this.setActivities(
              this.activities().map((a) =>
                a.id === createdItem.travelActivityId
                  ? { ...a, expenseItemId: createdItem.id }
                  : a,
              ),
            );
          }
          this.expenseChanged.emit();
          this.notifications.success('Expense item added to trip.');
        },
        error: (error: unknown) => {
          this.notifications.error(extractApiErrorMessage(error, 'Unable to add expense item.'));
        },
      });
  }

  protected openDetails(activity: TravelActivityDto): void {
    const ref = this.dialog.open(TravelActivityDetailDialog, {
      data: {
        activity,
        linkedExpense: this.getLinkedExpense(activity),
        canEdit: this.canManageActivities(),
      },
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result === 'edit') {
          this.openEditActivity(activity);
        }
      });
  }

  protected openEditActivity(activity: TravelActivityDto): void {
    const existingExpense = this.getLinkedExpense(activity);
    const ref = this.dialog.open(TravelActivityDialog, {
      data: {
        mode: 'edit',
        activity,
        linkedExpense: existingExpense,
        canManageExpense: this.canManageExpense(),
        minDate: this.departureDate(),
        maxDate: this.returnDate(),
      },
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(
        filter((result): result is TravelActivityDialogResult => result !== undefined),
        switchMap((result) => {
          this.isBusy.set(true);
          return this.activityService.update(activity.id, result.activity).pipe(
            switchMap((updated) =>
              this.syncActivityExpense$(updated, existingExpense, result.expense),
            ),
            finalize(() => this.isBusy.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ activity: updated, expenseSynced }) => {
          this.setActivities(
            this.activities().map((a) => (a.id === updated.id ? updated : a)),
          );
          if (expenseSynced) {
            this.expenseChanged.emit();
          }
          this.notifications.success(`Updated activity "${updated.title}".`);
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Unable to update trip activity.'),
          );
        },
      });
  }

  protected openAddExpenseForActivity(activity: TravelActivityDto): void {
    const ref = this.dialog.open(ExpenseItemDialog, {
      width: '440px',
      maxWidth: '92vw',
      data: {
        mode: 'add',
        minDate: this.departureDate(),
        maxDate: this.returnDate(),
        activities: this.activities(),
        preselectedActivityId: activity.id,
      },
    });

    ref
      .afterClosed()
      .pipe(
        filter((payload): payload is ExpenseItemUpsertPayload => payload !== undefined),
        switchMap((payload) => {
          this.isBusy.set(true);
          return this.ensureDraftClaim$().pipe(
            switchMap(() =>
              this.expenseClaimService.addItem(this.travelRequestId(), {
                ...payload,
                travelActivityId: payload.travelActivityId ?? activity.id,
              }),
            ),
            finalize(() => this.isBusy.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (createdItem) => {
          if (createdItem.travelActivityId === activity.id) {
            this.setActivities(
              this.activities().map((a) =>
                a.id === activity.id ? { ...a, expenseItemId: createdItem.id } : a,
              ),
            );
          }
          this.expenseChanged.emit();
          this.notifications.success(`Added expense to "${activity.title}".`);
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Unable to add associated expense.'),
          );
        },
      });
  }

  protected confirmDeleteActivity(activity: TravelActivityDto): void {
    const hasExpense = activity.expenseItemId !== null;
    const ref = this.dialog.open(ConfirmDialog, {
      data: {
        title: 'Delete Trip Activity?',
        subtitle: activity.title,
        message: hasExpense
          ? 'Deleting this activity will remove it from your itinerary. Its associated expense item will remain in your expense claim as a standalone expense.'
          : 'This activity will be permanently removed from your trip itinerary.',
        confirmLabel: 'Delete Activity',
        cancelLabel: 'Keep Activity',
        confirmColor: 'warn',
        icon: 'delete_outline',
      },
      autoFocus: false,
    });

    ref
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => {
          this.isBusy.set(true);
          return this.activityService
            .delete(activity.id)
            .pipe(finalize(() => this.isBusy.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.setActivities(this.activities().filter((a) => a.id !== activity.id));
          this.activityDeleted.emit(activity.id);
          this.notifications.success(`Deleted activity "${activity.title}".`);
        },
        error: (error: unknown) => {
          this.notifications.error(
            extractApiErrorMessage(error, 'Unable to delete trip activity.'),
          );
        },
      });
  }

  private ensureDraftClaim$(): Observable<unknown> {
    if (this.claimStatus() !== null) {
      return of(null);
    }
    return this.expenseClaimService.createClaim(this.travelRequestId());
  }

  private syncActivityExpense$(
    updated: TravelActivityDto,
    existingExpense: ExpenseItemDto | null,
    expenseForm: TravelActivityDialogResult['expense'],
  ): Observable<{ activity: TravelActivityDto; expenseSynced: boolean }> {
    const tripId = this.travelRequestId();

    if (expenseForm.enabled) {
      const payload: ExpenseItemUpsertPayload = {
        expenseDate: expenseForm.expenseDate,
        description: expenseForm.description,
        amount: expenseForm.amount,
        category: expenseForm.category,
        travelActivityId: updated.id,
      };

      if (existingExpense) {
        return this.expenseClaimService.updateItem(tripId, existingExpense.id, payload).pipe(
          map((item) => ({
            activity: { ...updated, expenseItemId: item.id },
            expenseSynced: true,
          })),
        );
      }

      return this.ensureDraftClaim$().pipe(
        switchMap(() => this.expenseClaimService.addItem(tripId, payload)),
        map((item) => ({
          activity: { ...updated, expenseItemId: item.id },
          expenseSynced: true,
        })),
      );
    }

    if (existingExpense) {
      return this.expenseClaimService
        .updateItem(tripId, existingExpense.id, {
          expenseDate: existingExpense.expenseDate,
          description: existingExpense.description,
          amount: existingExpense.amount,
          category: existingExpense.category ?? ExpenseCategory.Miscellaneous,
          travelActivityId: null,
        })
        .pipe(
          map(() => ({
            activity: { ...updated, expenseItemId: null },
            expenseSynced: true,
          })),
        );
    }

    return of({ activity: updated, expenseSynced: false });
  }

  private setActivities(list: readonly TravelActivityDto[]): void {
    const copy = [...list];
    this.activities.set(copy);
    this.activitiesChanged.emit(copy);
  }
}
