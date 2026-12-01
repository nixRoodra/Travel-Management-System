import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import {
  FLIGHT_CLASS_OPTIONS,
  FlightClass,
  TRAIN_CLASS_OPTIONS,
  TRAVEL_POLICY_TYPE_OPTIONS,
  TrainClass,
  TravelPolicyType,
} from '../../shared/models/tms-enums.model';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { nonWhitespaceRequired } from '../../shared/utilities/validators.util';
import { SEEDED_GRADE_OPTIONS } from '../employees/employees.models';
import { TravelPolicyDto, TravelPolicyUpsertPayload } from './travel-policies.models';
import { TravelPolicyService } from './travel-policy.service';

const effectiveDateRangeValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const from = group.get('effectiveFrom')?.value as Date | null;
  const to = group.get('effectiveTo')?.value as Date | null;
  if (!from || !to) {
    return null;
  }
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return toUtc < fromUtc ? { invalidDateRange: true } : null;
};

function toUtcIsoDate(date: Date): string {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString();
}

@Component({
  selector: 'app-travel-policy-form-page',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './travel-policy-form-page.html',
  styleUrl: './travel-policy-form-page.scss',
})
export class TravelPolicyFormPage implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly policyService = inject(TravelPolicyService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly saveErrorMessage = signal<string | null>(null);
  protected readonly isHistoricalLocked = signal(false);
  protected readonly existingPolicy = signal<TravelPolicyDto | null>(null);
  protected readonly selectedPolicyType = signal<TravelPolicyType>(
    TravelPolicyType.MaxEstimatedCost,
  );

  protected readonly TravelPolicyType = TravelPolicyType;
  protected readonly policyTypeOptions = TRAVEL_POLICY_TYPE_OPTIONS;
  protected readonly flightClassOptions = FLIGHT_CLASS_OPTIONS;
  protected readonly trainClassOptions = TRAIN_CLASS_OPTIONS;
  protected readonly gradeOptions = SEEDED_GRADE_OPTIONS;

  protected readonly policyId = computed(() => {
    const raw = this.id()?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  });

  protected readonly isEditMode = computed(() => this.policyId() !== null);

  protected readonly selectedPolicyTypeDescription = computed(
    () =>
      this.policyTypeOptions.find((o) => o.value === this.selectedPolicyType())?.description ?? '',
  );

  protected readonly form = this.fb.group(
    {
      name: ['', [nonWhitespaceRequired, Validators.maxLength(100)]],
      policyType: this.fb.control<TravelPolicyType>(TravelPolicyType.MaxEstimatedCost, [
        Validators.required,
      ]),
      description: ['', [nonWhitespaceRequired, Validators.maxLength(500)]],
      gradeId: this.fb.control<number | null>(null),
      numericValue: this.fb.control<number | null>(null),
      flightClass: this.fb.control<FlightClass | null>(null),
      trainClass: this.fb.control<TrainClass | null>(null),
      effectiveFrom: this.fb.control<Date | null>(new Date(), [Validators.required]),
      effectiveTo: this.fb.control<Date | null>(null),
    },
    { validators: effectiveDateRangeValidator },
  );

  constructor() {
    this.form.controls.policyType.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => {
        this.selectedPolicyType.set(type);
        this.applyPolicyTypeRules(type, true);
      });
  }

  ngOnInit(): void {
    const id = this.policyId();
    if (id !== null) {
      this.loadPolicy(id);
      return;
    }

    const replacement = (history.state as { replacementFrom?: TravelPolicyDto } | null)
      ?.replacementFrom;
    if (replacement) {
      this.patchFromPolicy(replacement, true);
    } else {
      this.applyPolicyTypeRules(this.form.controls.policyType.value, false);
    }
  }

  protected loadPolicy(id = this.policyId()): void {
    if (id === null) {
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.policyService
      .getById(id)
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (policy) => {
          this.existingPolicy.set(policy);
          this.patchFromPolicy(policy, false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(extractApiErrorMessage(error, 'Unable to load travel policy.'));
        },
      });
  }

  protected createReplacementPolicy(): void {
    const current = this.existingPolicy();
    void this.router.navigate(['/admin/travel-policies/new'], {
      state: { replacementFrom: current ?? undefined },
    });
  }

  protected onSubmit(): void {
    if (this.isHistoricalLocked()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (!raw.effectiveFrom) {
      return;
    }

    const payload: TravelPolicyUpsertPayload = {
      name: raw.name.trim(),
      policyType: raw.policyType,
      numericValue:
        raw.policyType === TravelPolicyType.MaxEstimatedCost ? raw.numericValue : null,
      flightClass:
        raw.policyType === TravelPolicyType.AllowedFlightClass ? raw.flightClass : null,
      trainClass: raw.policyType === TravelPolicyType.AllowedTrainClass ? raw.trainClass : null,
      description: raw.description.trim(),
      gradeId: raw.gradeId,
      effectiveFromUtc: toUtcIsoDate(raw.effectiveFrom),
      effectiveToUtc: raw.effectiveTo ? toUtcIsoDate(raw.effectiveTo) : null,
    };

    this.saveErrorMessage.set(null);
    this.isSubmitting.set(true);

    const id = this.policyId();
    const request$ =
      id !== null ? this.policyService.update(id, payload) : this.policyService.create(payload);

    request$
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          this.notifications.success(
            id !== null
              ? `Updated travel policy "${saved.name}".`
              : `Created travel policy "${saved.name}".`,
          );
          void this.router.navigateByUrl('/admin/travel-policies');
        },
        error: (error: unknown) => {
          const message = extractApiErrorMessage(error, 'Failed to save travel policy.');
          if (this.isHistoricalViolationError(message)) {
            this.isHistoricalLocked.set(true);
            this.form.disable({ emitEvent: false });
          }
          this.saveErrorMessage.set(message);
          this.notifications.error(message);
        },
      });
  }

  private patchFromPolicy(policy: TravelPolicyDto, asReplacement: boolean): void {
    this.selectedPolicyType.set(policy.policyType);
    this.form.reset(
      {
        name: asReplacement ? `${policy.name} (Replacement)` : policy.name,
        policyType: policy.policyType,
        description: policy.description,
        gradeId: policy.gradeId,
        numericValue: policy.numericValue,
        flightClass: policy.flightClass,
        trainClass: policy.trainClass,
        effectiveFrom: asReplacement ? new Date() : new Date(policy.effectiveFromUtc),
        effectiveTo:
          !asReplacement && policy.effectiveToUtc ? new Date(policy.effectiveToUtc) : null,
      },
      { emitEvent: false },
    );
    this.applyPolicyTypeRules(policy.policyType, false);
  }

  private applyPolicyTypeRules(type: TravelPolicyType, clearIrrelevant: boolean): void {
    const numCtrl = this.form.controls.numericValue;
    const flightCtrl = this.form.controls.flightClass;
    const trainCtrl = this.form.controls.trainClass;

    if (clearIrrelevant) {
      if (type !== TravelPolicyType.MaxEstimatedCost) {
        numCtrl.setValue(null, { emitEvent: false });
      }
      if (type !== TravelPolicyType.AllowedFlightClass) {
        flightCtrl.setValue(null, { emitEvent: false });
      }
      if (type !== TravelPolicyType.AllowedTrainClass) {
        trainCtrl.setValue(null, { emitEvent: false });
      }
    }

    numCtrl.setValidators(
      type === TravelPolicyType.MaxEstimatedCost
        ? [Validators.required, Validators.min(0.01)]
        : [],
    );
    flightCtrl.setValidators(
      type === TravelPolicyType.AllowedFlightClass ? [Validators.required] : [],
    );
    trainCtrl.setValidators(
      type === TravelPolicyType.AllowedTrainClass ? [Validators.required] : [],
    );

    numCtrl.updateValueAndValidity({ emitEvent: false });
    flightCtrl.updateValueAndValidity({ emitEvent: false });
    trainCtrl.updateValueAndValidity({ emitEvent: false });
  }

  private isHistoricalViolationError(message: string): boolean {
    const lower = message.toLowerCase();
    return lower.includes('recorded violations') || lower.includes('replacement policy');
  }
}
