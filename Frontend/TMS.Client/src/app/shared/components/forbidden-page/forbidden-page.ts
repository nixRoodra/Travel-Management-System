import { DOCUMENT, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { EmptyState } from '../empty-state/empty-state';
import { PageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-forbidden-page',
  standalone: true,
  imports: [RouterLink, MatButtonModule, PageHeader, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      title="Access Denied"
      subtitle="You do not have permission to view this page."
      [breadcrumbs]="[{ label: 'Dashboard', route: '/dashboard' }, { label: 'Access Denied' }]"
    />

    <app-empty-state
      class="forbidden-state"
      icon="gpp_bad"
      title="403 — Restricted Workspace"
      message="Your current role does not grant access to this workspace. Return to your dashboard or go back to the previous page."
    >
      <a mat-flat-button color="primary" routerLink="/dashboard">Back to Dashboard</a>
      <button mat-stroked-button type="button" (click)="goBack()">Go Back</button>
    </app-empty-state>
  `,
  styles: `
    :host {
      display: block;
    }

    .forbidden-state {
      --tms-empty-icon-bg: var(--tms-danger-bg);
      --tms-empty-icon-border: var(--tms-danger-border);
      --tms-empty-icon-fg: var(--tms-danger-fg);
    }
  `,
})
export class ForbiddenPage {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  protected goBack(): void {
    const historyLength = this.document.defaultView?.history.length ?? 0;
    if (historyLength > 1) {
      this.location.back();
      return;
    }

    void this.router.navigateByUrl('/dashboard');
  }
}
