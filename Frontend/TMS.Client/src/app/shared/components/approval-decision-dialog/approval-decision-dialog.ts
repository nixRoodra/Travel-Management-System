import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { nonWhitespaceRequired } from '../../utilities/validators.util';

export interface ApprovalDecisionDialogData {
  title: string;
  subtitle?: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmColor?: 'primary' | 'warn';
  icon?: string;
  commentsRequired: boolean;
  commentsLabel?: string;
  commentsPlaceholder?: string;
  maxLength?: number;
}

@Component({
  selector: 'app-approval-decision-dialog',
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
      <div class="dialog-icon-badge" [class.dialog-icon-badge--warn]="data.confirmColor === 'warn'">
        <mat-icon aria-hidden="true">{{
          data.icon ?? (data.confirmColor === 'warn' ? 'gavel' : 'task_alt')
        }}</mat-icon>
      </div>
      <h2 mat-dialog-title class="dialog-title">{{ data.title }}</h2>
    </div>

    <form [formGroup]="form" (ngSubmit)="onConfirm()" novalidate>
      <mat-dialog-content class="dialog-body">
        @if (data.subtitle) {
          <p class="dialog-subtitle tms-tabular">{{ data.subtitle }}</p>
        }

        <mat-form-field appearance="outline" class="comments-field">
          <mat-label>{{ data.commentsLabel ?? 'Comments' }}</mat-label>
          <textarea
            matInput
            rows="3"
            formControlName="comments"
            [placeholder]="
              data.commentsPlaceholder ??
              (data.commentsRequired ? 'Provide a clear reason...' : 'Optional comments...')
            "
          ></textarea>
          @if (form.controls.comments.hasError('required') && form.controls.comments.touched) {
            <mat-error>Comments are required for this action</mat-error>
          } @else if (form.controls.comments.hasError('maxlength')) {
            <mat-error>Comments cannot exceed {{ maxLength }} characters</mat-error>
          }
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button type="button" (click)="dialogRef.close(null)">
          {{ data.cancelLabel ?? 'Keep Decision Pending' }}
        </button>
        <button mat-flat-button [color]="data.confirmColor ?? 'primary'" type="submit">
          {{ data.confirmLabel }}
        </button>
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
      min-width: 380px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
    }

    .dialog-subtitle {
      margin: 0 0 var(--tms-space-4);
      font-size: 0.875rem;
      font-weight: 400;
      color: var(--tms-text-secondary);
      line-height: 1.5;
    }

    .comments-field {
      width: 100%;
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class ApprovalDecisionDialog {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly dialogRef = inject(
    MatDialogRef<ApprovalDecisionDialog, string | null>,
  );
  protected readonly data = inject<ApprovalDecisionDialogData>(MAT_DIALOG_DATA);
  protected readonly maxLength = this.data.maxLength ?? 1000;

  protected readonly form = this.fb.group({
    comments: [
      '',
      this.data.commentsRequired
        ? [nonWhitespaceRequired, Validators.maxLength(this.maxLength)]
        : [Validators.maxLength(this.maxLength)],
    ],
  });

  protected onConfirm(): void {
    const trimmed = this.form.controls.comments.value.trim();
    if (this.data.commentsRequired && trimmed.length === 0) {
      this.form.controls.comments.setValue('');
      this.form.controls.comments.markAsTouched();
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(trimmed);
  }
}
