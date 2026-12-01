import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { formatInr } from '../../../../shared/utilities/currency.util';

export interface RecordPaymentDialogData {
  reimbursementId: number;
  employeeName: string;
  destination: string;
  amount: number;
  cancelLabel?: string;
}

@Component({
  selector: 'app-record-payment-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-header">
      <div class="dialog-icon-badge">
        <mat-icon aria-hidden="true">payments</mat-icon>
      </div>
      <h2 mat-dialog-title class="dialog-title">Record Reimbursement Payment</h2>
    </div>

    <form [formGroup]="form" (ngSubmit)="onConfirm()" novalidate>
      <mat-dialog-content class="dialog-body">
        <div class="payment-summary">
          <div class="summary-row">
            <span>Reimbursement</span>
            <strong class="tms-tabular">#{{ data.reimbursementId }}</strong>
          </div>
          <div class="summary-row">
            <span>Employee</span>
            <strong>{{ data.employeeName }}</strong>
          </div>
          <div class="summary-row">
            <span>Trip</span>
            <strong>{{ data.destination }}</strong>
          </div>
          <div class="summary-row">
            <span>Payout Amount</span>
            <strong class="tms-tabular">{{ formatAmount(data.amount) }}</strong>
          </div>
        </div>

        <mat-form-field appearance="outline" class="ref-field">
          <mat-label>Payment Reference (Optional)</mat-label>
          <input
            matInput
            formControlName="paymentReference"
            placeholder="e.g. UTR-2026-00412 or NEFT-8841"
          />
          @if (form.controls.paymentReference.hasError('maxlength')) {
            <mat-error>Payment reference cannot exceed 100 characters</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button type="button" (click)="dialogRef.close(null)">
          {{ data.cancelLabel ?? 'Keep Pending' }}
        </button>
        <button mat-flat-button color="primary" type="submit">Confirm Payment</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .dialog-header {
      display: flex;
      align-items: center;
      gap: var(--tms-space-3);
      padding: var(--tms-space-4) var(--tms-space-6) var(--tms-space-2);
    }

    .dialog-icon-badge {
      width: 36px;
      height: 36px;
      border-radius: var(--tms-radius-md);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      background-color: var(--tms-bg-subtle);
      color: var(--tms-brand-primary);
      border: 1px solid var(--tms-border-subtle);
    }

    .dialog-title {
      margin: 0;
      padding: 0;
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.2;
      color: var(--tms-text-primary);
    }

    .dialog-body {
      min-width: 380px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .payment-summary {
      padding: var(--tms-space-3) var(--tms-space-4);
      margin-bottom: var(--tms-space-4);
      border-radius: var(--tms-radius-md);
      background-color: var(--tms-bg-subtle);
      border: 1px solid var(--tms-border-subtle);
      display: flex;
      flex-direction: column;
      gap: var(--tms-space-2);
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      gap: var(--tms-space-3);
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.5;
      color: var(--tms-text-secondary);

      strong {
        font-weight: 600;
        color: var(--tms-text-primary);
      }
    }

    .ref-field {
      width: 100%;
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class RecordPaymentDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly dialogRef = inject(
    MatDialogRef<RecordPaymentDialog, string | null>,
  );
  protected readonly data = inject<RecordPaymentDialogData>(MAT_DIALOG_DATA);
  protected readonly formatAmount = formatInr;

  protected readonly form = this.fb.group({
    paymentReference: ['', [Validators.maxLength(100)]],
  });

  protected onConfirm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(this.form.controls.paymentReference.value.trim());
  }
}
