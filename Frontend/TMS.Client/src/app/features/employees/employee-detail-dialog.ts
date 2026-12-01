import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { EmployeeDto, formatGradeLabel } from './employees.models';

export interface EmployeeDetailDialogData {
  employee: EmployeeDto;
  managerName: string;
}

@Component({
  selector: 'app-employee-detail-dialog',
  standalone: true,
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dialog-header">
      <div class="dialog-icon-badge">
        <mat-icon aria-hidden="true">badge</mat-icon>
      </div>
      <div>
        <h2 mat-dialog-title class="dialog-title">{{ data.employee.fullName }}</h2>
        <p class="dialog-subtitle tms-tabular">{{ data.employee.employeeCode }}</p>
      </div>
    </div>

    <mat-dialog-content class="dialog-body">
      <dl class="detail-grid">
        <div>
          <dt>Corporate Email</dt>
          <dd>{{ data.employee.email }}</dd>
        </div>
        <div>
          <dt>Portal Role</dt>
          <dd><span class="role-pill">{{ data.employee.roleName }}</span></dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{{ data.employee.departmentName }}</dd>
        </div>
        <div>
          <dt>Designation</dt>
          <dd>{{ data.employee.designation }}</dd>
        </div>
        <div>
          <dt>Grade</dt>
          <dd>{{ formatGrade(data.employee) }}</dd>
        </div>
        <div>
          <dt>Reporting Manager</dt>
          <dd>{{ data.managerName }}</dd>
        </div>
        <div>
          <dt>Account Created</dt>
          <dd class="tms-tabular">{{ data.employee.tmsAccountCreatedAt | date: 'mediumDate' }}</dd>
        </div>
      </dl>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="dialog-actions">
      <button mat-button type="button" (click)="dialogRef.close()">Close</button>
      <button mat-flat-button color="primary" type="button" (click)="dialogRef.close('edit')">
        <mat-icon aria-hidden="true">edit</mat-icon>
        Edit Employee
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
      min-width: 420px;
      padding-top: var(--tms-space-2);

      @media (max-width: 599.98px) {
        min-width: 0;
        width: 100%;
      }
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
        overflow-wrap: break-word;
      }
    }

    .role-pill {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: var(--tms-space-1) var(--tms-space-3);
      border-radius: var(--tms-radius-pill);
      background-color: var(--tms-bg-subtle);
      border: 1px solid var(--tms-border-subtle);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--tms-text-secondary);
    }

    .dialog-actions {
      gap: var(--tms-space-2);
    }
  `,
})
export class EmployeeDetailDialog {
  protected readonly dialogRef = inject(MatDialogRef<EmployeeDetailDialog, 'edit' | undefined>);
  protected readonly data = inject<EmployeeDetailDialogData>(MAT_DIALOG_DATA);

  protected formatGrade(emp: EmployeeDto): string {
    return formatGradeLabel(emp.gradeId, emp.gradeName);
  }
}
