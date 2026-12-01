import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  finalize,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import {
  FLIGHT_CLASS_OPTIONS,
  FlightClass,
  TRAIN_CLASS_OPTIONS,
  TRAVEL_MODE_OPTIONS,
  TrainClass,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { parseDateOnly, toDateOnlyString } from '../../shared/utilities/date.util';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { nonWhitespaceRequired } from '../../shared/utilities/validators.util';
import { CreateTravelRequestPayload, TravelRequestDto } from './travel-request.models';
import { TravelRequestService } from './travel-request.service';

function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const departure = control.get('departureDate')?.value as Date | null | undefined;
  const ret = control.get('returnDate')?.value as Date | null | undefined;
  if (departure instanceof Date && ret instanceof Date) {
    const startUtc = Date.UTC(departure.getFullYear(), departure.getMonth(), departure.getDate());
    const endUtc = Date.UTC(ret.getFullYear(), ret.getMonth(), ret.getDate());
    if (startUtc > endUtc) {
      return { dateRangeInvalid: true };
    }
  }
  return null;
}

@Component({
  selector: 'app-travel-request-form-page',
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
    MatRadioModule,
    MatSelectModule,
    PageHeader,
    SkeletonLoader,
    ErrorBanner,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './travel-request-form-page.html',
  styleUrl: './travel-request-form-page.scss',
})
export class TravelRequestFormPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly travelRequestService = inject(TravelRequestService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly reloadTrigger$ = new Subject<void>();

  readonly id = input<string | undefined>(undefined);

  protected readonly requestId = computed(() => {
    const raw = this.id();
    const parsed = raw ? Number(raw) : NaN;
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  });

  protected readonly savedDraftId = signal<number | null>(null);
  protected readonly effectiveRequestId = computed(
    () => this.requestId() ?? this.savedDraftId(),
  );
  protected readonly isEditMode = computed(() => this.effectiveRequestId() !== null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly nonDraftLocked = signal(false);

  protected readonly TravelMode = TravelMode;
  protected readonly modeOptions = TRAVEL_MODE_OPTIONS;
  protected readonly flightClassOptions = FLIGHT_CLASS_OPTIONS;
  protected readonly trainClassOptions = TRAIN_CLASS_OPTIONS;

  protected readonly form = this.fb.group(
    {
      destination: ['', [nonWhitespaceRequired, Validators.maxLength(150)]],
      purpose: ['', [nonWhitespaceRequired, Validators.maxLength(500)]],
      travelMode: this.fb.control<TravelMode>(TravelMode.Flight, [Validators.required]),
      flightClass: this.fb.control<FlightClass | null>(FlightClass.Economy, [Validators.required]),
      trainClass: this.fb.control<TrainClass | null>(null),
      departureDate: this.fb.control<Date | null>(null, [Validators.required]),
      returnDate: this.fb.control<Date | null>(null, [Validators.required]),
      estimatedCost: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(0.01),
      ]),
    },
    { validators: [dateRangeValidator] },
  );

  private readonly purposeValue = toSignal(
    this.form.controls.purpose.valueChanges.pipe(startWith(this.form.controls.purpose.value)),
    { initialValue: this.form.controls.purpose.value },
  );

  private readonly departureDateValue = toSignal(
    this.form.controls.departureDate.valueChanges.pipe(
      startWith(this.form.controls.departureDate.value),
    ),
    { initialValue: this.form.controls.departureDate.value },
  );

  private readonly returnDateValue = toSignal(
    this.form.controls.returnDate.valueChanges.pipe(
      startWith(this.form.controls.returnDate.value),
    ),
    { initialValue: this.form.controls.returnDate.value },
  );

  protected readonly purposeLength = computed(() => (this.purposeValue() ?? '').length);

  protected readonly tripDurationLabel = computed(() => {
    const dep = this.departureDateValue();
    const ret = this.returnDateValue();
    if (
      !(dep instanceof Date) ||
      !(ret instanceof Date) ||
      Number.isNaN(dep.getTime()) ||
      Number.isNaN(ret.getTime())
    ) {
      return null;
    }

    const startUtc = Date.UTC(dep.getFullYear(), dep.getMonth(), dep.getDate());
    const endUtc = Date.UTC(ret.getFullYear(), ret.getMonth(), ret.getDate());
    const nights = Math.round((endUtc - startUtc) / 86_400_000);
    if (nights < 0) {
      return null;
    }
    if (nights === 0) {
      return '1 day (same-day return)';
    }
    const days = nights + 1;
    return `${days} days (${nights} ${nights === 1 ? 'night' : 'nights'})`;
  });

  constructor() {
    this.form.controls.travelMode.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((mode) => this.syncClassValidators(mode));

    combineLatest([
      toObservable(this.requestId).pipe(distinctUntilChanged()),
      this.reloadTrigger$.pipe(startWith(undefined)),
    ])
      .pipe(
        switchMap(([id]) => {
          this.savedDraftId.set(null);
          this.nonDraftLocked.set(false);
          this.errorMessage.set(null);

          if (id === null) {
            this.isLoading.set(false);
            this.resetFormToDefaults();
            return EMPTY;
          }

          this.isLoading.set(true);
          return this.travelRequestService.getById(id).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(
                extractApiErrorMessage(error, 'Unable to load travel request.'),
              );
              return EMPTY;
            }),
            finalize(() => this.isLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((req) => this.applyLoadedRequest(req));
  }

  protected reloadCurrent(): void {
    this.reloadTrigger$.next();
  }

  protected saveDraft(): void {
    this.persist(false);
  }

  protected saveAndSubmit(): void {
    this.persist(true);
  }

  private persist(submitAfterSave: boolean): void {
    if (this.nonDraftLocked() || this.isSaving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.buildPayload();
    if (!payload) {
      return;
    }

    this.errorMessage.set(null);
    this.isSaving.set(true);

    const existingId = this.effectiveRequestId();
    const save$ =
      existingId !== null
        ? this.travelRequestService.update(existingId, payload)
        : this.travelRequestService.create(payload).pipe(
            tap((saved) => {
              this.savedDraftId.set(saved.id);
              this.location.replaceState(`/travel-requests/${saved.id}/edit`);
            }),
          );

    const flow$ = submitAfterSave
      ? save$.pipe(switchMap((saved) => this.travelRequestService.submit(saved.id)))
      : save$;

    flow$
      .pipe(
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          this.notifications.success(
            submitAfterSave
              ? 'Travel request submitted for manager approval.'
              : 'Travel request draft saved.',
          );
          void this.router.navigate(['/travel-requests', saved.id]);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(error, 'Failed to save travel request.'),
          );
        },
      });
  }

  private applyLoadedRequest(req: TravelRequestDto): void {
    this.form.enable({ emitEvent: false });
    this.syncClassValidators(req.travelMode);
    this.form.patchValue({
      destination: req.destination,
      purpose: req.purpose,
      travelMode: req.travelMode,
      flightClass: req.flightClass,
      trainClass: req.trainClass,
      departureDate: parseDateOnly(req.departureDate),
      returnDate: parseDateOnly(req.returnDate),
      estimatedCost: req.estimatedCost,
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();

    if (req.status !== TravelRequestStatus.Draft) {
      this.nonDraftLocked.set(true);
      this.form.disable({ emitEvent: false });
    }
  }

  private resetFormToDefaults(): void {
    this.form.enable({ emitEvent: false });
    this.syncClassValidators(TravelMode.Flight);
    this.form.reset({
      destination: '',
      purpose: '',
      travelMode: TravelMode.Flight,
      flightClass: FlightClass.Economy,
      trainClass: null,
      departureDate: null,
      returnDate: null,
      estimatedCost: null,
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private syncClassValidators(mode: TravelMode): void {
    const flightCtrl = this.form.controls.flightClass;
    const trainCtrl = this.form.controls.trainClass;

    if (mode === TravelMode.Flight) {
      flightCtrl.setValidators([Validators.required]);
      trainCtrl.clearValidators();
      trainCtrl.setValue(null, { emitEvent: false });
      if (!flightCtrl.value) {
        flightCtrl.setValue(FlightClass.Economy, { emitEvent: false });
      }
    } else {
      trainCtrl.setValidators([Validators.required]);
      flightCtrl.clearValidators();
      flightCtrl.setValue(null, { emitEvent: false });
      if (!trainCtrl.value) {
        trainCtrl.setValue(TrainClass.AC2Tier, { emitEvent: false });
      }
    }

    flightCtrl.updateValueAndValidity({ emitEvent: false });
    trainCtrl.updateValueAndValidity({ emitEvent: false });
  }

  private buildPayload(): CreateTravelRequestPayload | null {
    const raw = this.form.getRawValue();
    if (!raw.departureDate || !raw.returnDate || raw.estimatedCost === null) {
      return null;
    }

    return {
      destination: raw.destination.trim(),
      purpose: raw.purpose.trim(),
      travelMode: raw.travelMode,
      flightClass: raw.travelMode === TravelMode.Flight ? raw.flightClass : null,
      trainClass: raw.travelMode === TravelMode.Train ? raw.trainClass : null,
      departureDate: toDateOnlyString(raw.departureDate),
      returnDate: toDateOnlyString(raw.returnDate),
      estimatedCost: raw.estimatedCost,
    };
  }
}
