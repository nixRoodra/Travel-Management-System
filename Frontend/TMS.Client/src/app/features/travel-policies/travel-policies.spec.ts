import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import { FlightClass, TrainClass, TravelPolicyType } from '../../shared/models/tms-enums.model';
import { TravelPoliciesPage } from './travel-policies-page';
import { TravelPolicyDto } from './travel-policies.models';
import { TravelPolicyFormPage } from './travel-policy-form-page';
import { TravelPolicyService } from './travel-policy.service';

describe('TravelPolicy Management', () => {
  const samplePolicies: TravelPolicyDto[] = [
    {
      id: 1,
      name: 'Global Budget Cap',
      policyType: TravelPolicyType.MaxEstimatedCost,
      numericValue: 25000,
      flightClass: null,
      trainClass: null,
      description: 'Maximum budget for all grades',
      gradeId: null,
      gradeName: null,
      isActive: true,
      effectiveFromUtc: '2026-01-01T00:00:00Z',
      effectiveToUtc: null,
    },
    {
      id: 2,
      name: 'G2 Flight Cap',
      policyType: TravelPolicyType.AllowedFlightClass,
      numericValue: null,
      flightClass: FlightClass.Economy,
      trainClass: null,
      description: 'Economy only for G2',
      gradeId: 2,
      gradeName: 'G2',
      isActive: false,
      effectiveFromUtc: '2026-01-01T00:00:00Z',
      effectiveToUtc: null,
    },
  ];

  it('filters policies by type, grade, and status on TravelPoliciesPage', async () => {
    TestBed.configureTestingModule({
      imports: [TravelPoliciesPage],
      providers: [
        provideRouter([]),
        {
          provide: TravelPolicyService,
          useValue: {
            getAll: () => of(samplePolicies),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(TravelPoliciesPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      filteredPolicies: () => TravelPolicyDto[];
      onGradeFilterChange: (v: number | 'ALL' | 'GLOBAL') => void;
      onStatusFilterChange: (v: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
      formatGrade: (p: TravelPolicyDto) => string;
    };

    expect(comp.formatGrade(samplePolicies[0])).toBe('All Grades');

    comp.onGradeFilterChange('GLOBAL');
    expect(comp.filteredPolicies().map((p) => p.id)).toEqual([1]);

    comp.onGradeFilterChange('ALL');
    comp.onStatusFilterChange('INACTIVE');
    expect(comp.filteredPolicies().map((p) => p.id)).toEqual([2]);
  });

  it('clears irrelevant fields on policyType switch and locks form on historical violation error', async () => {
    const notificationsMock = { success: () => {}, error: () => {} };

    TestBed.configureTestingModule({
      imports: [TravelPolicyFormPage],
      providers: [
        provideRouter([]),
        provideNativeDateAdapter(),
        { provide: NotificationService, useValue: notificationsMock },
        {
          provide: TravelPolicyService,
          useValue: {
            getById: () => of(samplePolicies[0]),
            update: () =>
              throwError(
                () =>
                  new HttpErrorResponse({
                    status: 400,
                    error: {
                      detail:
                        'A policy with recorded violations cannot be modified. Create a replacement policy instead.',
                    },
                  }),
              ),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(TravelPolicyFormPage);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: {
        controls: {
          policyType: { setValue: (v: TravelPolicyType) => void };
          numericValue: { value: number | null };
          trainClass: { setValue: (v: TrainClass | null) => void };
        };
      };
      onSubmit: () => void;
      isHistoricalLocked: () => boolean;
    };

    // Switch type from MaxEstimatedCost to AllowedTrainClass -> numericValue should clear
    comp.form.controls.policyType.setValue(TravelPolicyType.AllowedTrainClass);
    expect(comp.form.controls.numericValue.value).toBeNull();

    comp.form.controls.trainClass.setValue(TrainClass.AC2Tier);
    comp.onSubmit();
    await fixture.whenStable();

    expect(comp.isHistoricalLocked()).toBe(true);
  });
});
