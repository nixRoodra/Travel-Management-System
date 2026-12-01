import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ErrorBanner } from '../../../shared/components/error-banner/error-banner';
import { extractApiErrorMessage } from '../../../shared/utilities/http-error.util';

export interface DemoCredentialPreset {
  readonly label: string;
  readonly email: string;
  readonly password: string;
}

const DEMO_CREDENTIAL_PRESETS: readonly DemoCredentialPreset[] = [
  {
    label: 'Login as Employee',
    email: 'raj@tms.com',
    password: 'Password@Emp',
  },
  {
    label: 'Manager',
    email: 'RahulShah@gmail.com',
    password: 'Password@Manager',
  },
  {
    label: 'Finance',
    email: 'RAMFIN@GMAIL.COM',
    password: 'Password@Fin',
  },
];

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    ErrorBanner,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly hidePassword = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly demoPresets = DEMO_CREDENTIAL_PRESETS;

  protected readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required]],
  });

  protected togglePasswordVisibility(): void {
    this.hidePassword.update((hidden) => !hidden);
  }

  protected fillDemoCredentials(preset: DemoCredentialPreset): void {
    this.errorMessage.set(null);
    this.loginForm.setValue({
      email: preset.email,
      password: preset.password,
    });
    this.loginForm.markAsDirty();
    this.loginForm.updateValueAndValidity();
  }

  protected onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.isSubmitting.set(true);

    const credentials = this.loginForm.getRawValue();

    this.authService
      .login(credentials)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (user) => {
          this.notifications.success(`Welcome back, ${user.fullName}.`);
          const returnUrl = this.sanitizeReturnUrl(
            this.route.snapshot.queryParamMap.get('returnUrl'),
          );
          void this.router.navigateByUrl(returnUrl);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            extractApiErrorMessage(
              error,
              'Sign in failed. Please check your credentials and try again.',
            ),
          );
        },
      });
  }

  private sanitizeReturnUrl(rawUrl: string | null): string {
    if (!rawUrl || !rawUrl.startsWith('/') || rawUrl.startsWith('//') || rawUrl === '/login') {
      return '/dashboard';
    }
    return rawUrl;
  }
}
