import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  EXPENSE_CATEGORY_OPTIONS,
  ExpenseCategory,
} from '../../../../shared/models/tms-enums.model';
import { parseDateOnly, toDateOnlyString } from '../../../../shared/utilities/date.util';
import { nonWhitespaceRequired } from '../../../../shared/utilities/validators.util';
import { TravelActivityDto } from '../../../my-trips/travel-activity.models';
import { ExpenseItemDto, ExpenseItemUpsertPayload } from '../../expense-claim.models';

export interface ExpenseItemDialogData {
  mode: 'add' | 'edit';
  item?: ExpenseItemDto;
  minDate?: string;
  maxDate?: string;
  activities?: readonly TravelActivityDto[];
  preselectedActivityId?: number | null;
}

@Component({
  selector: 'app-expense-item-dialog',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title class="dialog-title">
      {{ data.mode === 'edit' ? 'Edit Expense Item' : 'Add Expense Item' }}
    </h2>

    <form [formGroup]="form" (ngSubmit)="onSave()" novalidate>
      <mat-dialog-content class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Expense Date</mat-label>
          <input
            matInput
            class="tms-tabular"
            [matDatepicker]="picker"
            formControlName="expenseDate"
            [min]="minDate"
            [max]="maxDate"
          />
          <mat-datepicker-toggle matIconSuffix [for]="picker" />
          <mat-datepicker #picker />
          @if (minDate && maxDate) {
            <mat-hint class="trip-window-hint tms-tabular">
              Trip window: {{ minDate | date: 'mediumDate' }} – {{ maxDate | date: 'mediumDate' }}
            </mat-hint>
          }
          @if (form.controls.expenseDate.hasError('required') && form.controls.expenseDate.touched) {
            <mat-error>Expense date is required</mat-error>
          } @else if (
            form.controls.expenseDate.hasError('matDatepickerMin') ||
            form.controls.expenseDate.hasError('matDatepickerMax')
          ) {
            <mat-error>Expense date must fall within the trip window</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Description</mat-label>
          <input
            matInput
            formControlName="description"
            placeholder="e.g. Airport taxi, Hotel stay, Meals"
          />
          @if (form.controls.description.hasError('required') && form.controls.description.touched) {
            <mat-error>Description is required</mat-error>
          } @else if (form.controls.description.hasError('maxlength')) {
            <mat-error>Description cannot exceed 300 characters</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select formControlName="category">
            @for (cat of categoryOptions; track cat.value) {
              <mat-option [value]="cat.value">{{ cat.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (activities.length > 0) {
          <mat-form-field appearance="outline">
            <mat-label>Associated Activity (Optional)</mat-label>
            <mat-select formControlName="travelActivityId">
              <mat-option [value]="null">None (Standalone Expense)</mat-option>
              @for (act of activities; track act.id) {
                <mat-option [value]="act.id" [disabled]="isActivityTaken(act)">
                  {{ act.title }}
                  @if (isActivityTaken(act)) {
                    (Already linked)
                  }
                </mat-option>
              }
            </mat-select>
            <mat-hint>Leave as None for a standalone expense, or link to one activity</mat-hint>
          </mat-form-field>
        }

        <mat-form-field appearance="outline">
          <mat-label>Amount (INR)</mat-label>
          <span matTextPrefix>₹&nbsp;</span>
          <input
            matInput
            class="tms-tabular"
            type="number"
            step="0.01"
            min="0.01"
            formControlName="amount"
          />
          @if (form.controls.amount.hasError('required') && form.controls.amount.touched) {
            <mat-error>Amount is required</mat-error>
          } @else if (form.controls.amount.hasError('min')) {
            <mat-error>Amount must be greater than zero</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button type="button" (click)="dialogRef.close()">Discard Changes</button>
        <button mat-flat-button color="primary" type="submit">
          {{ data.mode === 'edit' ? 'Save Changes' : 'Add Item' }}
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
      min-width: 340px;
      padding-top: var(--tms-space-2);
      font-size: 0.875rem;
      font-weight: 400;

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .trip-window-hint {
      font-size: 0.75rem;
      font-weight: 400;
      color: var(--tms-text-muted);
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class ExpenseItemDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly dialogRef = inject(
    MatDialogRef<ExpenseItemDialog, ExpenseItemUpsertPayload>,
  );
  protected readonly data = inject<ExpenseItemDialogData>(MAT_DIALOG_DATA);

  protected readonly minDate = this.data.minDate ? parseDateOnly(this.data.minDate) : null;
  protected readonly maxDate = this.data.maxDate ? parseDateOnly(this.data.maxDate) : null;
  protected readonly categoryOptions = EXPENSE_CATEGORY_OPTIONS;
  protected readonly activities = this.data.activities ?? [];

  protected readonly form = this.fb.group({
    expenseDate: this.fb.control<Date | null>(
      this.data.item ? parseDateOnly(this.data.item.expenseDate) : (this.minDate ?? new Date()),
      [Validators.required],
    ),
    description: [
      this.data.item?.description ?? '',
      [nonWhitespaceRequired, Validators.maxLength(300)],
    ],
    category: this.fb.control<ExpenseCategory>(
      this.data.item?.category ?? ExpenseCategory.Food,
      [Validators.required],
    ),
    travelActivityId: this.fb.control<number | null>(
      this.data.item?.travelActivityId ?? this.data.preselectedActivityId ?? null,
    ),
    amount: this.fb.control<number | null>(this.data.item?.amount ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
  });

  protected isActivityTaken(activity: TravelActivityDto): boolean {
    return (
      activity.expenseItemId !== null && activity.expenseItemId !== this.data.item?.id
    );
  }

  protected onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (!raw.expenseDate || raw.amount === null) {
      return;
    }

    this.dialogRef.close({
      expenseDate: toDateOnlyString(raw.expenseDate),
      description: raw.description.trim(),
      amount: raw.amount,
      category: raw.category,
      travelActivityId: raw.travelActivityId,
    });
  }
}
