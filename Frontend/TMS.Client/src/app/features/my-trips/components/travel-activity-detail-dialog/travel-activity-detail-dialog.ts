import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { formatInr } from '../../../../shared/utilities/currency.util';
import { ExpenseItemDto } from '../../../expense-claims/expense-claim.models';
import { TravelActivityDto } from '../../travel-activity.models';

export interface TravelActivityDetailDialogData {
  activity: TravelActivityDto;
  linkedExpense: ExpenseItemDto | null;
  canEdit: boolean;
}

@Component({
  selector: 'app-travel-activity-detail-dialog',
  standalone: true,
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-header">
      <div class="dialog-icon-badge">
        <mat-icon aria-hidden="true">event_note</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ data.activity.title }}</h2>
        <p class="dialog-subtitle">{{ data.activity.location }}</p>
      </div>
    </div>

    <mat-dialog-content class="dialog-body">
      @if (data.activity.description) {
        <p class="activity-description">{{ data.activity.description }}</p>
      }

      <dl class="detail-grid">
        <div>
          <dt>Start Date &amp; Time</dt>
          <dd class="tms-tabular">{{ data.activity.startDateTime | date: 'medium' }}</dd>
        </div>
        <div>
          <dt>End Date &amp; Time</dt>
          <dd class="tms-tabular">{{ data.activity.endDateTime | date: 'medium' }}</dd>
        </div>
        <div class="full-span">
          <dt>Associated Expense</dt>
          <dd>
            @if (data.linkedExpense; as exp) {
              <span class="expense-pill tms-tabular">
                {{ exp.description }} — {{ formatAmount(exp.amount) }}
              </span>
            } @else if (data.activity.expenseItemId) {
              <span class="expense-pill tms-tabular">
                Expense #{{ data.activity.expenseItemId }}
              </span>
            } @else {
              <span class="muted-value">No expense linked</span>
            }
          </dd>
        </div>
      </dl>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" (click)="dialogRef.close()">Close</button>
      @if (data.canEdit) {
        <button mat-flat-button color="primary" type="button" (click)="dialogRef.close('edit')">
          <mat-icon aria-hidden="true">edit</mat-icon>
          Edit Activity
        </button>
      }
    </mat-dialog-actions>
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

    .dialog-subtitle {
      margin: var(--tms-space-1) 0 0;
      font-size: 0.75rem;
      color: var(--tms-text-muted);
    }

    .dialog-body {
      min-width: 400px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .activity-description {
      margin: 0 0 var(--tms-space-4);
      font-size: 0.875rem;
      line-height: 1.5;
      color: var(--tms-text-secondary);
    }

    .detail-grid {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--tms-space-4);

      @media (max-width: 599.98px) {
        grid-template-columns: 1fr;
      }

      dt {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--tms-text-muted);
        margin-bottom: var(--tms-space-1);
      }

      dd {
        margin: 0;
        font-size: 0.875rem;
        color: var(--tms-text-primary);
      }
    }

    .full-span {
      grid-column: 1 / -1;
    }

    .expense-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--tms-space-3);
      border-radius: var(--tms-radius-pill);
      background-color: var(--tms-bg-subtle);
      border: 1px solid var(--tms-border-subtle);
      font-size: 0.75rem;
      font-weight: 600;
    }

    .muted-value {
      color: var(--tms-text-muted);
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class TravelActivityDetailDialog {
  protected readonly dialogRef = inject(
    MatDialogRef<TravelActivityDetailDialog, 'edit' | undefined>,
  );
  protected readonly data = inject<TravelActivityDetailDialogData>(MAT_DIALOG_DATA);
  protected readonly formatAmount = formatInr;
}
