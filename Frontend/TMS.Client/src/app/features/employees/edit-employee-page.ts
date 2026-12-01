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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { ErrorBanner } from '../../shared/components/error-banner/error-banner';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { SkeletonLoader } from '../../shared/components/skeleton-loader/skeleton-loader';
import { extractApiErrorMessage } from '../../shared/utilities/http-error.util';
import { nonWhitespaceRequired } from '../../shared/utilities/validators.util';
import {
  DepartmentOption,
  EmployeeDto,
  SEEDED_GRADE_OPTIONS,
} from './employees.models';
import { EmployeesService } from './employees.service';

@Component({
  selector: 'app-edit-employee-page',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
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
  templateUrl: './edit-employee-page.html',
  styleUrl: './edit-employee-page.scss',
})
export class EditEmployeePage implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly employeesService = inject(EmployeesService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string | undefined>(undefined);

  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly saveErrorMessage = signal<string | null>(null);
  protected readonly employee = signal<EmployeeDto | null>(null);
  protected readonly employees = signal<EmployeeDto[]>([]);
  protected readonly useManualDepartmentId = signal(false);
  protected readonly gradeDefaultedFromMissingApiField = signal(false);

  protected readonly gradeOptions = SEEDED_GRADE_OPTIONS;

  protected readonly employeeId = computed(() => {
    const raw = this.id()?.trim();
    if (!raw || !/^\d+$/.test(raw)) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  });

  protected readonly managers = computed(() => {
    const currentId = this.employeeId();
    const currentManagerId = this.employee()?.managerId ?? null;
    return this.employees().filter(
      (e) =>
        e.employeeId !== currentId &&
        (e.roleName === 'Manager' || e.employeeId === currentManagerId),
    );
  });

  protected readonly knownDepartments = computed<DepartmentOption[]>(() => {
    const map = new Map<number, string>();
    for (const emp of this.employees()) {
      if (!map.has(emp.departmentId)) {
        map.set(emp.departmentId, emp.departmentName);
      }
    }
    const current = this.employee();
    if (current && !map.has(current.departmentId)) {
      map.set(current.departmentId, current.departmentName);
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly form = this.fb.group({
    fullName: ['', [nonWhitespaceRequired, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    employeeCode: ['', [nonWhitespaceRequired, Validators.maxLength(30)]],
    departmentId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    designation: ['', [nonWhitespaceRequired, Validators.maxLength(100)]],
    gradeId: this.fb.control<number>(1, [Validators.required, Validators.min(1)]),
    managerId: this.fb.control<number | null>(null),
  });

  ngOnInit(): void {
    this.loadEmployeeData();
  }

  protected loadEmployeeData(): void {
    const id = this.employeeId();
    if (id === null) {
      this.errorMessage.set('Invalid employee ID.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      employee: this.employeesService.getById(id),
      employees: this.employeesService.getAll(),
    })
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ employee, employees }) => {
          this.employee.set(employee);
          this.employees.set(employees);
          this.patchFormFromEmployee(employee);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(error, 'Unable to load employee details.'),
          );
        },
      });
  }

  protected toggleManualDepartment(): void {
    this.useManualDepartmentId.update((v) => !v);
  }

  protected onSubmit(): void {
    const id = this.employeeId();
    if (id === null) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.departmentId === null) {
      return;
    }

    if (raw.managerId === id) {
      this.saveErrorMessage.set('An employee cannot be assigned as their own manager.');
      return;
    }

    this.saveErrorMessage.set(null);
    this.isSubmitting.set(true);

    this.employeesService
      .update(id, {
        fullName: raw.fullName.trim(),
        email: raw.email.trim(),
        employeeCode: raw.employeeCode.trim(),
        departmentId: raw.departmentId,
        designation: raw.designation.trim(),
        gradeId: raw.gradeId,
        managerId: raw.managerId,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.employee.set(updated);
          this.patchFormFromEmployee(updated, raw.gradeId);
          this.notifications.success(
            `Updated employee ${updated.fullName} (${updated.employeeCode}).`,
          );
        },
        error: (error: unknown) => {
          const message = extractApiErrorMessage(error, 'Failed to update employee details.');
          this.saveErrorMessage.set(message);
          this.notifications.error(message);
        },
      });
  }

  private patchFormFromEmployee(employee: EmployeeDto, fallbackGradeId = 1): void {
    const hasGradeId = employee.gradeId != null && employee.gradeId > 0;
    this.gradeDefaultedFromMissingApiField.set(!hasGradeId);

    this.form.reset({
      fullName: employee.fullName,
      email: employee.email,
      employeeCode: employee.employeeCode,
      departmentId: employee.departmentId,
      designation: employee.designation,
      gradeId: hasGradeId ? employee.gradeId! : fallbackGradeId,
      managerId: employee.managerId,
    });
  }
}
