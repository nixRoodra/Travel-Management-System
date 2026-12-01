import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EmployeeDto, RoleDto } from '../../../employees/employees.models';
import { AdminDashboardSection } from './admin-dashboard-section';

function createEmployee(
  employeeId: number,
  overrides: Partial<EmployeeDto> = {},
): EmployeeDto {
  return {
    employeeId,
    userId: 100 + employeeId,
    fullName: `Staff ${employeeId}`,
    email: `staff${employeeId}@company.com`,
    employeeCode: `EMP-00${employeeId}`,
    roleId: 1,
    roleName: 'Employee',
    departmentId: 1,
    departmentName: 'Engineering',
    designation: 'Software Engineer',
    managerId: null,
    tmsAccountCreatedAt: `2026-11-${String(10 + employeeId).padStart(2, '0')}T09:00:00Z`,
    ...overrides,
  };
}

const SAMPLE_ROLES: readonly RoleDto[] = [
  { id: 1, name: 'Employee' },
  { id: 2, name: 'Manager' },
  { id: 3, name: 'Finance' },
  { id: 4, name: 'Admin' },
];

describe('AdminDashboardSection', () => {
  async function setup(
    employees: readonly EmployeeDto[],
    roles: readonly RoleDto[] = SAMPLE_ROLES,
    isCompact = false,
  ) {
    TestBed.configureTestingModule({
      imports: [AdminDashboardSection],
      providers: [provideRouter([])],
    });

    const fixture = TestBed.createComponent(AdminDashboardSection);
    fixture.componentRef.setInput('employees', employees);
    fixture.componentRef.setInput('roles', roles);
    fixture.componentRef.setInput('isCompact', isCompact);
    await fixture.whenStable();
    return fixture;
  }

  it('renders 4 KPI cards linking to /admin/employees with accurate counts and manager percentage', async () => {
    const employees: EmployeeDto[] = [
      createEmployee(1, { roleName: 'Admin', departmentName: 'IT' }),
      createEmployee(2, { roleName: 'Finance', departmentName: 'Finance' }),
      createEmployee(3, { roleName: 'Manager', departmentName: 'Engineering' }),
      createEmployee(4, { roleName: 'Manager', departmentName: 'Operations' }),
      createEmployee(5, { roleName: 'Employee', departmentName: 'Engineering' }),
    ];

    const fixture = await setup(employees, SAMPLE_ROLES);
    const host = fixture.nativeElement as HTMLElement;
    const kpiCards = Array.from(host.querySelectorAll('app-kpi-card a.kpi-card')) as HTMLAnchorElement[];

    expect(kpiCards).toHaveLength(4);
    expect(kpiCards.map((c) => c.getAttribute('href'))).toEqual([
      '/admin/employees',
      '/admin/employees',
      '/admin/employees',
      '/admin/employees',
    ]);

    expect(kpiCards[0].querySelector('.kpi-label')?.textContent?.trim()).toBe('Total Employees');
    expect(kpiCards[0].querySelector('.kpi-value')?.textContent?.trim()).toBe('5');

    expect(kpiCards[1].querySelector('.kpi-label')?.textContent?.trim()).toBe('Departments');
    expect(kpiCards[1].querySelector('.kpi-value')?.textContent?.trim()).toBe('4');

    expect(kpiCards[2].querySelector('.kpi-label')?.textContent?.trim()).toBe('Active Roles');
    expect(kpiCards[2].querySelector('.kpi-value')?.textContent?.trim()).toBe('4');

    expect(kpiCards[3].querySelector('.kpi-label')?.textContent?.trim()).toBe('Managers & Leads');
    expect(kpiCards[3].querySelector('.kpi-value')?.textContent?.trim()).toBe('2');
    expect(kpiCards[3].querySelector('.kpi-subtitle')?.textContent?.trim()).toBe('40% of workforce');
  });

  it('renders role distribution proportion bars using --tms-* CSS tokens for all 4 roles', async () => {
    const employees: EmployeeDto[] = [
      createEmployee(1, { roleName: 'Admin' }),
      createEmployee(2, { roleName: 'Finance' }),
      createEmployee(3, { roleName: 'Manager' }),
      createEmployee(4, { roleName: 'Employee' }),
    ];

    const fixture = await setup(employees);
    const host = fixture.nativeElement as HTMLElement;
    const items = Array.from(host.querySelectorAll('.role-bar-item'));

    expect(items).toHaveLength(4);
    expect(items.map((el) => el.querySelector('.role-name')?.textContent?.trim())).toEqual([
      'Admin',
      'Finance',
      'Manager',
      'Employee',
    ]);
    expect(items.map((el) => el.querySelector('.role-stats')?.textContent?.trim())).toEqual([
      '1 (25%)',
      '1 (25%)',
      '1 (25%)',
      '1 (25%)',
    ]);

    const fills = items.map((el) => el.querySelector('.role-fill') as HTMLElement);
    expect(fills.map((el) => el.style.width)).toEqual(['25%', '25%', '25%', '25%']);
    expect(fills.map((el) => el.style.backgroundColor)).toEqual([
      'var(--tms-nav-active-fg)',
      'var(--tms-status-success-fg)',
      'var(--tms-status-completed-fg)',
      'var(--tms-status-draft-fg)',
    ]);
  });

  it('sorts Recently Onboarded Staff descending by tmsAccountCreatedAt capped at 5 and formats DateOnly', async () => {
    const employees: EmployeeDto[] = [
      createEmployee(1, { fullName: 'Oldest User', tmsAccountCreatedAt: '2026-10-01' }),
      createEmployee(2, { fullName: 'Second User', tmsAccountCreatedAt: '2026-11-10' }),
      createEmployee(3, { fullName: 'Third User', tmsAccountCreatedAt: '2026-11-15' }),
      createEmployee(4, { fullName: 'Fourth User', tmsAccountCreatedAt: '2026-11-20' }),
      createEmployee(5, { fullName: 'Fifth User', tmsAccountCreatedAt: '2026-11-25' }),
      createEmployee(6, { fullName: 'Sixth User', tmsAccountCreatedAt: '2026-11-28' }),
      createEmployee(7, { fullName: 'Newest User', tmsAccountCreatedAt: '2026-12-01' }),
    ];

    const fixture = await setup(employees);
    const host = fixture.nativeElement as HTMLElement;
    const rows = Array.from(host.querySelectorAll('table.tms-table tbody tr'));

    expect(rows).toHaveLength(5);
    expect(rows[0].textContent).toContain('Newest User');
    expect(rows[0].textContent).toContain('Dec 1, 2026');
    expect(rows[4].textContent).toContain('Third User');
    expect(host.textContent).not.toContain('Oldest User');
    expect(host.textContent).not.toContain('Second User');

    const viewAllLink = host.querySelector('a.panel-action-link') as HTMLAnchorElement;
    expect(viewAllLink.getAttribute('href')).toBe('/admin/employees');
  });

  it('renders empty state with /admin/employees/new CTA and supports compact KPI mode', async () => {
    const fixture = await setup([], SAMPLE_ROLES, true);
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelectorAll('.kpi-card--compact')).toHaveLength(4);
    expect(host.textContent).toContain('0% of workforce');

    const emptyState = host.querySelector('app-empty-state');
    expect(emptyState).toBeTruthy();
    expect(emptyState?.textContent).toContain('No employees onboarded yet');

    const addCta = emptyState?.querySelector('a[routerLink="/admin/employees/new"]');
    expect(addCta).toBeTruthy();
    expect(addCta?.getAttribute('href')).toBe('/admin/employees/new');
    expect(addCta?.textContent?.trim()).toBe('Add Employee');
  });
});
