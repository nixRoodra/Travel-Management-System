import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  subtitle?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?: 'primary' | 'warn';
  icon?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-header">
      <div class="dialog-icon-badge" [class.dialog-icon-badge--warn]="data.confirmColor === 'warn'">
        <mat-icon aria-hidden="true">{{
          data.icon ?? (data.confirmColor === 'warn' ? 'warning_amber' : 'help_outline')
        }}</mat-icon>
      </div>
      <h2 mat-dialog-title class="dialog-title">{{ data.title }}</h2>
    </div>

    <mat-dialog-content class="dialog-body">
      @if (data.subtitle) {
        <p class="dialog-subtitle">{{ data.subtitle }}</p>
      }
      <p class="dialog-message">{{ data.message }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" (click)="dialogRef.close(false)">
        {{ data.cancelLabel ?? 'Keep Current Status' }}
      </button>
      <button
        mat-flat-button
        [color]="data.confirmColor ?? 'primary'"
        type="button"
        (click)="dialogRef.close(true)"
      >
        {{ data.confirmLabel ?? 'Confirm Action' }}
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

      &--warn {
        background-color: var(--tms-status-rejected-bg);
        color: var(--tms-status-rejected-fg);
        border-color: var(--tms-status-rejected-border);
      }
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
      min-width: 340px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .dialog-subtitle {
      margin: 0 0 var(--tms-space-2);
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.5;
      color: var(--tms-text-primary);
    }

    .dialog-message {
      margin: 0;
      font-size: 0.875rem;
      font-weight: 400;
      color: var(--tms-text-secondary);
      line-height: 1.5;
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class ConfirmDialog {
  protected readonly dialogRef = inject(MatDialogRef<ConfirmDialog, boolean>);
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}
