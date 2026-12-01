import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let snackBarOpenSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    snackBarOpenSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        NotificationService,
        { provide: MatSnackBar, useValue: { open: snackBarOpenSpy } },
      ],
    });

    service = TestBed.inject(NotificationService);
  });

  it('opens success snackbar with Dismiss action, top-end position, 3500ms default duration, and tms-snackbar-success panelClass', () => {
    service.success('Travel request submitted.');

    expect(snackBarOpenSpy).toHaveBeenCalledWith('Travel request submitted.', 'Dismiss', {
      duration: 3500,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-success'],
    });
  });

  it('opens error snackbar with Dismiss action, top-end position, 5000ms default duration, and tms-snackbar-error panelClass', () => {
    service.error('Failed to save changes.');

    expect(snackBarOpenSpy).toHaveBeenCalledWith('Failed to save changes.', 'Dismiss', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-error'],
    });
  });

  it('opens info snackbar with Dismiss action, top-end position, 3500ms default duration, and tms-snackbar-info panelClass', () => {
    service.info('You have been signed out.');

    expect(snackBarOpenSpy).toHaveBeenCalledWith('You have been signed out.', 'Dismiss', {
      duration: 3500,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-info'],
    });
  });

  it('supports custom duration overrides across success, error, and info notifications', () => {
    service.success('Saved', 2000);
    service.error('Blocked', 8000);
    service.info('Synced', 4200);

    expect(snackBarOpenSpy).toHaveBeenNthCalledWith(1, 'Saved', 'Dismiss', {
      duration: 2000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-success'],
    });
    expect(snackBarOpenSpy).toHaveBeenNthCalledWith(2, 'Blocked', 'Dismiss', {
      duration: 8000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-error'],
    });
    expect(snackBarOpenSpy).toHaveBeenNthCalledWith(3, 'Synced', 'Dismiss', {
      duration: 4200,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['tms-snackbar-info'],
    });
  });
});
