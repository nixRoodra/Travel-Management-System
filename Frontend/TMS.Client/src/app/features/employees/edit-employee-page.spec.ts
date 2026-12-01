import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { EditEmployeePage } from './edit-employee-page';
import { EmployeeDto } from './employees.models';
import { EmployeesService } from './employees.service';

describe('EditEmployeePage', () => {
  const sampleEmployees: EmployeeDto[] = [
    {
      employeeId: 1,
      userId: 1,
      fullName: 'Grace Hopper',
      email: 'grace@company.com',
      employeeCode: 'EMP-001',
      roleId: 2,
      roleName: 'Manager',
      departmentId: 10,
      departmentName: 'Engineering',
      designation: 'Engineering Manager',
      managerId: null,
      tmsAccountCreatedAt: '2026-11-01T10:00:00Z',
    },
    {
      employeeId: 2,
      userId: 2,
      fullName: 'Ada Lovelace',
      email: 'ada@company.com',
      employeeCode: 'EMP-002',
      roleId: 1,
      roleName: 'Employee',
      departmentId: 10,
      departmentName: 'Engineering',
      designation: 'Staff Engineer',
      managerId: 1,
      tmsAccountCreatedAt: '2026-11-02T10:00:00Z',
    },
  ];

  it('prepopulates form, excludes self from managers, and submits PUT payload without roleId/password', async () => {
    let capturedPayload: unknown = null;
    const notificationsMock = {
      success: () => {},
      error: () => {},
    };

    TestBed.configureTestingModule({
      imports: [EditEmployeePage],
      providers: [
        provideRouter([]),
        { provide: NotificationService, useValue: notificationsMock },
        {
          provide: EmployeesService,
          useValue: {
            getById: () => of(sampleEmployees[0]),
            getAll: () => of(sampleEmployees),
            update: (_id: number, payload: unknown) => {
              capturedPayload = payload;
              return of({ ...sampleEmployees[0], fullName: 'Grace Updated' });
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(EditEmployeePage);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      managers: () => EmployeeDto[];
      form: { controls: { fullName: { setValue: (v: string) => void } } };
      onSubmit: () => void;
      employee: () => EmployeeDto | null;
    };

    expect(comp.managers().some((m) => m.employeeId === 1)).toBe(false);

    comp.form.controls.fullName.setValue('Grace Updated');
    comp.onSubmit();
    await fixture.whenStable();

    expect(capturedPayload).toEqual({
      fullName: 'Grace Updated',
      email: 'grace@company.com',
      employeeCode: 'EMP-001',
      departmentId: 10,
      designation: 'Engineering Manager',
      gradeId: 1,
      managerId: null,
    });
    expect(comp.employee()?.fullName).toBe('Grace Updated');
  });

  it('surfaces error message when update fails', async () => {
    let errorNotified = false;

    TestBed.configureTestingModule({
      imports: [EditEmployeePage],
      providers: [
        provideRouter([]),
        {
          provide: NotificationService,
          useValue: {
            success: () => {},
            error: () => {
              errorNotified = true;
            },
          },
        },
        {
          provide: EmployeesService,
          useValue: {
            getById: () => of(sampleEmployees[1]),
            getAll: () => of(sampleEmployees),
            update: () => throwError(() => new Error('Update failed')),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(EditEmployeePage);
    fixture.componentRef.setInput('id', '2');
    fixture.detectChanges();
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      onSubmit: () => void;
      saveErrorMessage: () => string | null;
    };

    comp.onSubmit();
    await fixture.whenStable();

    expect(errorNotified).toBe(true);
    expect(comp.saveErrorMessage()).toBeTruthy();
  });
});
