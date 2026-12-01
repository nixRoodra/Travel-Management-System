import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { NotificationService } from '../../core/services/notification.service';
import {
  FlightClass,
  TrainClass,
  TravelMode,
  TravelRequestStatus,
} from '../../shared/models/tms-enums.model';
import { TravelRequestFormPage } from './travel-request-form-page';
import { TravelRequestDto } from './travel-request.models';
import { TravelRequestService } from './travel-request.service';

describe('TravelRequestFormPage', () => {
  let createSpy: ReturnType<typeof vi.fn>;
  let updateSpy: ReturnType<typeof vi.fn>;
  let getByIdSpy: ReturnType<typeof vi.fn>;
  let submitSpy: ReturnType<typeof vi.fn>;
  let router: Router;
  let location: Location;

  const createdDraft: TravelRequestDto = {
    id: 15,
    employeeId: 10,
    destination: 'Munich',
    purpose: 'Client sync',
    travelMode: TravelMode.Train,
    flightClass: null,
    trainClass: TrainClass.AC2Tier,
    departureDate: '2026-12-01',
    returnDate: '2026-12-03',
    estimatedCost: 450,
    status: TravelRequestStatus.Draft,
    createdAtUtc: '2026-11-25T10:00:00Z',
    submittedAtUtc: null,
  };

  beforeEach(() => {
    createSpy = vi.fn().mockReturnValue(of(createdDraft));
    updateSpy = vi.fn().mockReturnValue(of(createdDraft));
    getByIdSpy = vi.fn().mockReturnValue(
      of({
        ...createdDraft,
        id: 20,
        destination: 'Singapore',
        purpose: 'Regional workshop',
        departureDate: '2026-12-10',
        returnDate: '2026-12-13',
      }),
    );
    submitSpy = vi.fn().mockReturnValue(
      of({
        ...createdDraft,
        status: TravelRequestStatus.PendingManagerApproval,
      }),
    );

    TestBed.configureTestingModule({
      imports: [TravelRequestFormPage],
      providers: [
        provideRouter([]),
        provideNativeDateAdapter(),
        {
          provide: TravelRequestService,
          useValue: {
            create: createSpy,
            update: updateSpy,
            getById: getByIdSpy,
            submit: submitSpy,
          },
        },
        {
          provide: NotificationService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
        },
      ],
    });

    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
  });

  it('switches required class control when travel mode changes from Flight to Train', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: {
        controls: {
          travelMode: { setValue: (v: TravelMode) => void };
          flightClass: { value: FlightClass | null };
          trainClass: { value: TrainClass | null };
        };
      };
    };

    expect(comp.form.controls.flightClass.value).toBe(FlightClass.Economy);
    expect(comp.form.controls.trainClass.value).toBeNull();

    comp.form.controls.travelMode.setValue(TravelMode.Train);

    expect(comp.form.controls.flightClass.value).toBeNull();
    expect(comp.form.controls.trainClass.value).toBe(TrainClass.AC2Tier);
  });

  it('flags dateRangeInvalid when departureDate is after returnDate', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: {
        patchValue: (v: Record<string, unknown>) => void;
        hasError: (err: string) => boolean;
      };
    };

    comp.form.patchValue({
      departureDate: new Date(2026, 11, 10),
      returnDate: new Date(2026, 11, 5),
    });

    expect(comp.form.hasError('dateRangeInvalid')).toBe(true);
  });

  it('formats DateOnly fields cleanly and sends null for unused class on saveDraft', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: { patchValue: (v: Record<string, unknown>) => void };
      saveDraft: () => void;
    };

    comp.form.patchValue({
      destination: 'Munich',
      purpose: 'Client sync',
      travelMode: TravelMode.Train,
      trainClass: TrainClass.AC2Tier,
      departureDate: new Date(2026, 11, 1),
      returnDate: new Date(2026, 11, 3),
      estimatedCost: 450,
    });
    comp.saveDraft();

    expect(createSpy).toHaveBeenCalledWith({
      destination: 'Munich',
      purpose: 'Client sync',
      travelMode: TravelMode.Train,
      flightClass: null,
      trainClass: TrainClass.AC2Tier,
      departureDate: '2026-12-01',
      returnDate: '2026-12-03',
      estimatedCost: 450,
    });
  });

  it('rejects whitespace-only destination and purpose via nonWhitespaceRequired', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: {
        patchValue: (v: Record<string, unknown>) => void;
        controls: {
          destination: { hasError: (e: string) => boolean };
          purpose: { hasError: (e: string) => boolean };
        };
      };
      saveDraft: () => void;
    };

    comp.form.patchValue({
      destination: '   ',
      purpose: '   \t ',
      departureDate: new Date(2026, 11, 1),
      returnDate: new Date(2026, 11, 2),
      estimatedCost: 1200,
    });

    expect(comp.form.controls.destination.hasError('required')).toBe(true);
    expect(comp.form.controls.purpose.hasError('required')).toBe(true);

    comp.saveDraft();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('computes live tripDurationLabel for multi-day and same-day trips', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: { patchValue: (v: Record<string, unknown>) => void };
      tripDurationLabel: () => string | null;
    };

    comp.form.patchValue({
      departureDate: new Date(2026, 11, 1),
      returnDate: new Date(2026, 11, 4),
    });
    fixture.detectChanges();

    expect(comp.tripDurationLabel()).toBe('4 days (3 nights)');
    expect((fixture.nativeElement as HTMLElement).querySelector('.duration-chip')?.textContent).toContain(
      '4 days (3 nights)',
    );

    comp.form.patchValue({
      departureDate: new Date(2026, 11, 1),
      returnDate: new Date(2026, 11, 1),
    });
    fixture.detectChanges();

    expect(comp.tripDurationLabel()).toBe('1 day (same-day return)');
  });

  it('persists savedDraftId and updates URL via Location.replaceState so retry never duplicates drafts', async () => {
    const replaceStateSpy = vi.spyOn(location, 'replaceState');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    submitSpy
      .mockReturnValueOnce(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { detail: 'No reporting manager assigned.' },
            }),
        ),
      )
      .mockReturnValueOnce(
        of({
          ...createdDraft,
          status: TravelRequestStatus.PendingManagerApproval,
        }),
      );

    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      form: { patchValue: (v: Record<string, unknown>) => void };
      isEditMode: () => boolean;
      saveAndSubmit: () => void;
    };

    comp.form.patchValue({
      destination: 'Munich',
      purpose: 'Client sync',
      travelMode: TravelMode.Train,
      trainClass: TrainClass.AC2Tier,
      departureDate: new Date(2026, 11, 1),
      returnDate: new Date(2026, 11, 3),
      estimatedCost: 450,
    });

    comp.saveAndSubmit();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).toHaveBeenCalledWith('/travel-requests/15/edit');
    expect(comp.isEditMode()).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();

    const banner = (fixture.nativeElement as HTMLElement).querySelector('app-error-banner');
    expect(banner?.textContent).toContain('No reporting manager assigned.');

    comp.saveAndSubmit();
    await fixture.whenStable();

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(15, {
      destination: 'Munich',
      purpose: 'Client sync',
      travelMode: TravelMode.Train,
      flightClass: null,
      trainClass: TrainClass.AC2Tier,
      departureDate: '2026-12-01',
      returnDate: '2026-12-03',
      estimatedCost: 450,
    });
    expect(submitSpy).toHaveBeenCalledTimes(2);
    expect(navigateSpy).toHaveBeenCalledWith(['/travel-requests', 15]);
  });

  it('reactively loads draft when :id input transitions and resets on create mode', async () => {
    const fixture = TestBed.createComponent(TravelRequestFormPage);
    await fixture.whenStable();

    const comp = fixture.componentInstance as unknown as {
      isEditMode: () => boolean;
      form: { controls: { destination: { value: string } } };
    };

    expect(comp.isEditMode()).toBe(false);
    expect(getByIdSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('id', '20');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(getByIdSpy).toHaveBeenCalledWith(20);
    expect(comp.isEditMode()).toBe(true);
    expect(comp.form.controls.destination.value).toBe('Singapore');

    fixture.componentRef.setInput('id', undefined);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(comp.isEditMode()).toBe(false);
    expect(comp.form.controls.destination.value).toBe('');
  });
});
