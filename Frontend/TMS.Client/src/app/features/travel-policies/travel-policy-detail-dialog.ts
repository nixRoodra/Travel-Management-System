import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  TravelPolicyType,
  formatFlightClass,
  formatTrainClass,
  formatTravelPolicyType,
} from '../../shared/models/tms-enums.model';
import { formatInr } from '../../shared/utilities/currency.util';
import { TravelPolicyDto, formatPolicyGrade } from './travel-policies.models';

@Component({
  selector: 'app-travel-policy-detail-dialog',
  standalone: true,
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-header">
      <div class="dialog-icon-badge">
        <mat-icon aria-hidden="true">policy</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ policy.name }}</h2>
        <span
          class="policy-status-pill"
          [class.policy-status-pill--active]="policy.isActive"
          [class.policy-status-pill--inactive]="!policy.isActive"
        >
          {{ policy.isActive ? 'Active' : 'Inactive' }}
        </span>
      </div>
    </div>

    <mat-dialog-content class="dialog-body">
      <p class="policy-description">{{ policy.description }}</p>

      <dl class="detail-grid">
        <div>
          <dt>Policy Type</dt>
          <dd>{{ formatType(policy.policyType) }}</dd>
        </div>
        <div>
          <dt>Applicable Grade</dt>
          <dd>{{ formatGrade(policy) }}</dd>
        </div>
        <div>
          <dt>Configuration Value</dt>
          <dd class="tms-tabular">{{ formatConfigValue(policy) }}</dd>
        </div>
        <div>
          <dt>Effective From</dt>
          <dd class="tms-tabular">{{ policy.effectiveFromUtc | date: 'mediumDate' }}</dd>
        </div>
        <div>
          <dt>Effective Until</dt>
          <dd class="tms-tabular">
            {{ policy.effectiveToUtc ? (policy.effectiveToUtc | date: 'mediumDate') : 'No expiration' }}
          </dd>
        </div>
      </dl>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" (click)="dialogRef.close()">Close</button>
      <button mat-flat-button color="primary" type="button" (click)="dialogRef.close('edit')">
        <mat-icon aria-hidden="true">edit</mat-icon>
        Edit Policy
      </button>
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
      margin: 0 0 var(--tms-space-1);
      padding: 0;
      font-size: 1.25rem;
      font-weight: 600;
      line-height: 1.2;
      color: var(--tms-text-primary);
    }

    .policy-status-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px var(--tms-space-2);
      border-radius: var(--tms-radius-pill);
      font-size: 0.75rem;
      font-weight: 600;
      border: 1px solid transparent;

      &--active {
        background-color: var(--tms-status-approved-bg);
        color: var(--tms-status-approved-fg);
        border-color: var(--tms-status-approved-border);
      }

      &--inactive {
        background-color: var(--tms-status-draft-bg);
        color: var(--tms-status-draft-fg);
        border-color: var(--tms-status-draft-border);
      }
    }

    .dialog-body {
      min-width: 420px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .policy-description {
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

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class TravelPolicyDetailDialog {
  protected readonly dialogRef = inject(MatDialogRef<TravelPolicyDetailDialog, 'edit' | undefined>);
  protected readonly policy = inject<TravelPolicyDto>(MAT_DIALOG_DATA);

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
}
