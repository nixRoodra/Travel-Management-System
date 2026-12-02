import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  EXPENSE_CATEGORY_OPTIONS,
  ExpenseCategory,
} from '../../../../shared/models/tms-enums.model';
import { parseDateOnly, toDateOnlyString } from '../../../../shared/utilities/date.util';
import { nonWhitespaceRequired } from '../../../../shared/utilities/validators.util';
import { ExpenseItemDto } from '../../../expense-claims/expense-claim.models';
import { TravelActivityDto, TravelActivityUpsertPayload } from '../../travel-activity.models';

export interface TravelActivityDialogData {
  mode: 'add' | 'edit';
  activity?: TravelActivityDto;
  linkedExpense?: ExpenseItemDto | null;
  canManageExpense?: boolean;
  minDate?: string;
  maxDate?: string;
}

export interface TravelActivityDialogResult {
  activity: TravelActivityUpsertPayload;
  expense: {
    enabled: boolean;
    expenseDate: string;
    description: string;
    category: ExpenseCategory;
    amount: number;
    receiptFiles: File[];
  };
}

const ALLOWED_RECEIPT_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

function splitIsoDateTime(iso: string): { date: Date; time: string } {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return { date: now, time: '09:00' };
  }
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return {
    date: new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()),
    time: `${hh}:${mm}`,
  };
}

function combineDateAndTime(date: Date, time: string): string {
  const [hhRaw, mmRaw] = time.split(':');
  const hh = Number(hhRaw ?? 0);
  const mm = Number(mmRaw ?? 0);
  const datePart = toDateOnlyString(date);
  return `${datePart}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}

const activityWindowValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const startDate = group.get('startDate')?.value as Date | null;
  const startTime = group.get('startTime')?.value as string | undefined;
  const endDate = group.get('endDate')?.value as Date | null;
  const endTime = group.get('endTime')?.value as string | undefined;
  if (!startDate || !startTime || !endDate || !endTime) {
    return null;
  }
  const startIso = combineDateAndTime(startDate, startTime);
  const endIso = combineDateAndTime(endDate, endTime);
  return endIso <= startIso ? { invalidActivityRange: true } : null;
};

@Component({
  selector: 'app-travel-activity-dialog',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="dialog-title">
      {{ data.mode === 'edit' ? 'Edit Trip Activity' : 'Add Trip Activity' }}
    </h2>

    <form [formGroup]="form" (ngSubmit)="onSave()" novalidate>
      <mat-dialog-content class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Title</mat-label>
          <input
            matInput
            formControlName="title"
            placeholder="e.g. Flight to Bengaluru, Hotel Check-in, Client Meeting"
          />
          @if (form.controls.title.hasError('required') && form.controls.title.touched) {
            <mat-error>Activity title is required</mat-error>
          } @else if (form.controls.title.hasError('maxlength')) {
            <mat-error>Title cannot exceed 150 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Location</mat-label>
          <input
            matInput
            formControlName="location"
            placeholder="e.g. Terminal 2, Taj MG Road, Client HQ"
          />
          @if (form.controls.location.hasError('required') && form.controls.location.touched) {
            <mat-error>Location is required</mat-error>
          } @else if (form.controls.location.hasError('maxlength')) {
            <mat-error>Location cannot exceed 250 characters</mat-error>
          }
        </mat-form-field>

        <div class="datetime-row">
          <mat-form-field appearance="outline">
            <mat-label>Start Date</mat-label>
            <input
              matInput
              class="tms-tabular"
              [matDatepicker]="startPicker"
              formControlName="startDate"
              [min]="minDate"
              [max]="maxDate"
            />
            <mat-datepicker-toggle matIconSuffix [for]="startPicker" />
            <mat-datepicker #startPicker />
            @if (form.controls.startDate.hasError('required') && form.controls.startDate.touched) {
              <mat-error>Start date is required</mat-error>
            } @else if (
              form.controls.startDate.hasError('matDatepickerMin') ||
              form.controls.startDate.hasError('matDatepickerMax')
            ) {
              <mat-error>Must fall within trip dates</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Start Time</mat-label>
            <input matInput type="time" class="tms-tabular" formControlName="startTime" />
            @if (form.controls.startTime.hasError('required') && form.controls.startTime.touched) {
              <mat-error>Start time is required</mat-error>
            }
          </mat-form-field>
        </div>

        <div class="datetime-row">
          <mat-form-field appearance="outline">
            <mat-label>End Date</mat-label>
            <input
              matInput
              class="tms-tabular"
              [matDatepicker]="endPicker"
              formControlName="endDate"
              [min]="minDate"
              [max]="maxDate"
            />
            <mat-datepicker-toggle matIconSuffix [for]="endPicker" />
            <mat-datepicker #endPicker />
            @if (form.controls.endDate.hasError('required') && form.controls.endDate.touched) {
              <mat-error>End date is required</mat-error>
            } @else if (
              form.controls.endDate.hasError('matDatepickerMin') ||
              form.controls.endDate.hasError('matDatepickerMax')
            ) {
              <mat-error>Must fall within trip dates</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>End Time</mat-label>
            <input matInput type="time" class="tms-tabular" formControlName="endTime" />
            @if (form.controls.endTime.hasError('required') && form.controls.endTime.touched) {
              <mat-error>End time is required</mat-error>
            }
          </mat-form-field>
        </div>

        @if (minDate && maxDate) {
          <p class="trip-window-hint tms-tabular">
            Trip window: {{ minDate | date: 'mediumDate' }} – {{ maxDate | date: 'mediumDate' }}
          </p>
        }

        @if (form.hasError('invalidActivityRange')) {
          <p class="range-error" role="alert">
            Activity end date &amp; time must be after start date &amp; time.
          </p>
        }

        <mat-form-field appearance="outline">
          <mat-label>Description (Optional)</mat-label>
          <textarea
            matInput
            rows="2"
            formControlName="description"
            placeholder="Flight number, booking reference, meeting agenda, or notes..."
          ></textarea>
          @if (form.controls.description.hasError('maxlength')) {
            <mat-error>Description cannot exceed 500 characters</mat-error>
          }
        </mat-form-field>

        <mat-divider />

        <div class="expense-section">
          <mat-checkbox
            formControlName="includeExpense"
            [disabled]="!canManageExpense"
          >
            Include Associated Expense
          </mat-checkbox>

          @if (!canManageExpense) {
            <p class="expense-locked-hint">
              Associated expenses cannot be modified because the expense claim is already submitted or finalized.
            </p>
          }

          @if (form.controls.includeExpense.value && canManageExpense) {
            <div class="expense-fields">
              <div class="datetime-row">
                <mat-form-field appearance="outline">
                  <mat-label>Expense Date</mat-label>
                  <input
                    matInput
                    class="tms-tabular"
                    [matDatepicker]="expPicker"
                    formControlName="expenseDate"
                    [min]="minDate"
                    [max]="maxDate"
                  />
                  <mat-datepicker-toggle matIconSuffix [for]="expPicker" />
                  <mat-datepicker #expPicker />
                  @if (
                    form.controls.expenseDate.hasError('required') &&
                    form.controls.expenseDate.touched
                  ) {
                    <mat-error>Expense date is required</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Category</mat-label>
                  <mat-select formControlName="expenseCategory">
                    @for (cat of categoryOptions; track cat.value) {
                      <mat-option [value]="cat.value">{{ cat.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="datetime-row">
                <mat-form-field appearance="outline">
                  <mat-label>Expense Description</mat-label>
                  <input
                    matInput
                    formControlName="expenseDescription"
                    placeholder="e.g. Flight ticket, Hotel stay"
                  />
                  @if (
                    form.controls.expenseDescription.hasError('required') &&
                    form.controls.expenseDescription.touched
                  ) {
                    <mat-error>Expense description is required</mat-error>
                  } @else if (form.controls.expenseDescription.hasError('maxlength')) {
                    <mat-error>Cannot exceed 300 characters</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Amount (INR)</mat-label>
                  <span matTextPrefix>₹&nbsp;</span>
                  <input
                    matInput
                    class="tms-tabular"
                    type="number"
                    step="0.01"
                    min="0.01"
                    formControlName="expenseAmount"
                  />
                  @if (
                    form.controls.expenseAmount.hasError('required') &&
                    form.controls.expenseAmount.touched
                  ) {
                    <mat-error>Amount is required</mat-error>
                  } @else if (form.controls.expenseAmount.hasError('min')) {
                    <mat-error>Must be &gt; 0</mat-error>
                  }
                </mat-form-field>
              </div>

              <div class="receipt-upload-block">
                <div class="receipt-upload-header">
                  <input
                    #receiptInput
                    type="file"
                    hidden
                    multiple
                    accept=".jpg,.jpeg,.png,.pdf"
                    (change)="onReceiptFilesSelected($event)"
                  />
                  <button
                    mat-stroked-button
                    type="button"
                    (click)="receiptInput.click()"
                  >
                    <mat-icon aria-hidden="true">attach_file</mat-icon>
                    Attach Receipt
                  </button>
                  <span class="receipt-hint">JPG, PNG, or PDF (max 5 MB)</span>
                </div>

                @if (receiptError()) {
                  <p class="range-error" role="alert">{{ receiptError() }}</p>
                }

                @if (data.linkedExpense?.receipts?.length) {
                  <div class="receipt-chip-row">
                    @for (existing of data.linkedExpense!.receipts; track existing.id) {
                      <span class="receipt-pill">
                        <mat-icon aria-hidden="true">description</mat-icon>
                        <span>{{ existing.fileName }}</span>
                      </span>
                    }
                  </div>
                }

                @if (pendingReceiptFiles().length > 0) {
                  <div class="receipt-chip-row">
                    @for (file of pendingReceiptFiles(); track $index) {
                      <span class="receipt-pill receipt-pill--new">
                        <mat-icon aria-hidden="true">upload_file</mat-icon>
                        <span>{{ file.name }}</span>
                        <button
                          type="button"
                          class="receipt-remove-btn"
                          [attr.aria-label]="'Remove ' + file.name"
                          (click)="removePendingReceipt($index)"
                        >
                          <mat-icon aria-hidden="true">close</mat-icon>
                        </button>
                      </span>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button type="button" (click)="dialogRef.close()">Cancel</button>
        <button mat-flat-button color="primary" type="submit">
          {{ data.mode === 'edit' ? 'Save Activity' : 'Add Activity' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .dialog-title {
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.2;
      color: var(--tms-text-primary);
    }

    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-3);
      min-width: 440px;
      padding-top: var(--tms-space-2);
      font-size: 0.875rem;

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .datetime-row {
      display: grid;
      grid-template-columns: 1fr 150px;
      gap: var(--tms-space-3);

      @media (max-width: 599.98px) {
        grid-template-columns: 1fr;
      }
    }

    .trip-window-hint,
    .expense-locked-hint {
      margin: calc(var(--tms-space-2) * -1) 0 0;
      font-size: 0.75rem;
      color: var(--tms-text-muted);
    }

    .expense-locked-hint {
      margin-top: var(--tms-space-1);
    }

    .range-error {
      margin: 0;
      font-size: 0.75rem;
      color: var(--tms-status-rejected-fg);
    }

    .expense-section {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-2);
    }

    .receipt-upload-block {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-2);
    }

    .receipt-upload-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--tms-space-2);
    }

    .receipt-hint {
      font-size: 0.75rem;
      color: var(--tms-text-muted);
    }

    .receipt-chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--tms-space-1);
    }

    .receipt-pill {
      display: inline-flex;
      align-items: center;
      gap: var(--tms-space-1);
      padding: 2px var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
      border: 1px solid var(--tms-border-subtle);
      background-color: var(--tms-bg-subtle);
      font-size: 0.75rem;
      color: var(--tms-text-primary);

      mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
        color: var(--tms-text-secondary);
      }

      &--new {
        border-color: var(--tms-brand-primary-border);
        background-color: var(--tms-brand-primary-soft);
      }
    }

    .receipt-remove-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;
      color: var(--tms-text-muted);

      &:hover {
        color: var(--tms-danger-fg);
      }
    }

    .expense-fields {
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-3);
      padding-top: var(--tms-space-2);
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class TravelActivityDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly dialogRef = inject(
    MatDialogRef<TravelActivityDialog, TravelActivityDialogResult>,
  );
  protected readonly data = inject<TravelActivityDialogData>(MAT_DIALOG_DATA);

  protected readonly minDate = this.data.minDate ? parseDateOnly(this.data.minDate) : null;
  protected readonly maxDate = this.data.maxDate ? parseDateOnly(this.data.maxDate) : null;
  protected readonly categoryOptions = EXPENSE_CATEGORY_OPTIONS;
  protected readonly canManageExpense = this.data.canManageExpense ?? true;

  private readonly initialStart = this.data.activity
    ? splitIsoDateTime(this.data.activity.startDateTime)
    : { date: this.minDate ?? new Date(), time: '09:00' };

  private readonly initialEnd = this.data.activity
    ? splitIsoDateTime(this.data.activity.endDateTime)
    : { date: this.minDate ?? new Date(), time: '10:00' };

  private readonly hasLinkedExpense = Boolean(this.data.linkedExpense);

  protected readonly form = this.fb.group(
    {
      title: [
        this.data.activity?.title ?? '',
        [nonWhitespaceRequired, Validators.maxLength(150)],
      ],
      location: [
        this.data.activity?.location ?? '',
        [nonWhitespaceRequired, Validators.maxLength(250)],
      ],
      startDate: this.fb.control<Date | null>(this.initialStart.date, [Validators.required]),
      startTime: [this.initialStart.time, [Validators.required]],
      endDate: this.fb.control<Date | null>(this.initialEnd.date, [Validators.required]),
      endTime: [this.initialEnd.time, [Validators.required]],
      description: [this.data.activity?.description ?? '', [Validators.maxLength(500)]],
      includeExpense: [this.hasLinkedExpense],
      expenseDate: this.fb.control<Date | null>(
        this.data.linkedExpense
          ? parseDateOnly(this.data.linkedExpense.expenseDate)
          : this.initialStart.date,
      ),
      expenseCategory: this.fb.control<ExpenseCategory>(
        this.data.linkedExpense?.category ?? ExpenseCategory.Transport,
      ),
      expenseDescription: [this.data.linkedExpense?.description ?? ''],
      expenseAmount: this.fb.control<number | null>(this.data.linkedExpense?.amount ?? null),
    },
    { validators: activityWindowValidator },
  );

  constructor() {
    this.applyExpenseValidators(this.hasLinkedExpense && this.canManageExpense);
    this.form.controls.includeExpense.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((enabled) => {
      this.applyExpenseValidators(enabled && this.canManageExpense);
      if (enabled && !this.form.controls.expenseDescription.value.trim()) {
        this.form.controls.expenseDescription.setValue(this.form.controls.title.value.trim());
      }
      if (enabled && !this.form.controls.expenseDate.value) {
        this.form.controls.expenseDate.setValue(this.form.controls.startDate.value);
      }
    });
  }

  protected readonly pendingReceiptFiles = signal<File[]>([]);
  protected readonly receiptError = signal<string | null>(null);

  protected onReceiptFilesSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    if (files.length === 0) {
      return;
    }

    this.receiptError.set(null);
    const valid: File[] = [];
    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (!ALLOWED_RECEIPT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
        this.receiptError.set('Only JPG, JPEG, PNG, and PDF files are allowed.');
        continue;
      }
      if (file.size <= 0 || file.size > MAX_RECEIPT_BYTES) {
        this.receiptError.set('Each receipt file must be between 1 byte and 5 MB.');
        continue;
      }
      valid.push(file);
    }

    if (valid.length > 0) {
      this.pendingReceiptFiles.update((curr) => [...curr, ...valid]);
    }
  }

  protected removePendingReceipt(index: number): void {
    this.pendingReceiptFiles.update((curr) => curr.filter((_, i) => i !== index));
  }

  protected onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (!raw.startDate || !raw.endDate) {
      return;
    }

    const trimmedDesc = raw.description.trim();
    const expenseEnabled = raw.includeExpense && this.canManageExpense;

    this.dialogRef.close({
      activity: {
        title: raw.title.trim(),
        location: raw.location.trim(),
        description: trimmedDesc.length > 0 ? trimmedDesc : null,
        startDateTime: combineDateAndTime(raw.startDate, raw.startTime),
        endDateTime: combineDateAndTime(raw.endDate, raw.endTime),
      },
      expense: {
        enabled: expenseEnabled,
        expenseDate: raw.expenseDate
          ? toDateOnlyString(raw.expenseDate)
          : toDateOnlyString(raw.startDate),
        description: raw.expenseDescription.trim() || raw.title.trim(),
        category: raw.expenseCategory,
        amount: raw.expenseAmount ?? 0,
        receiptFiles: expenseEnabled ? this.pendingReceiptFiles() : [],
      },
    });
  }

  private applyExpenseValidators(enabled: boolean): void {
    const dateCtrl = this.form.controls.expenseDate;
    const descCtrl = this.form.controls.expenseDescription;
    const amtCtrl = this.form.controls.expenseAmount;

    dateCtrl.setValidators(enabled ? [Validators.required] : []);
    descCtrl.setValidators(enabled ? [nonWhitespaceRequired, Validators.maxLength(300)] : []);
    amtCtrl.setValidators(enabled ? [Validators.required, Validators.min(0.01)] : []);

    dateCtrl.updateValueAndValidity({ emitEvent: false });
    descCtrl.updateValueAndValidity({ emitEvent: false });
    amtCtrl.updateValueAndValidity({ emitEvent: false });
  }
}
