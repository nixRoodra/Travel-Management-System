import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { triggerBlobDownload } from '../../utilities/file-download.util';

export interface ReceiptViewerDialogData {
  fileName: string;
  blob: Blob;
}

@Component({
  selector: 'app-receipt-viewer-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="receipt-viewer-header">
      <div class="title-wrap">
        <mat-icon class="header-icon" aria-hidden="true">
          {{ isPdf ? 'picture_as_pdf' : isImage ? 'image' : 'receipt_long' }}
        </mat-icon>
        <h2 mat-dialog-title class="viewer-title">{{ data.fileName }}</h2>
      </div>
      <button
        mat-icon-button
        type="button"
        class="close-viewer-btn"
        mat-dialog-close
        aria-label="Close receipt viewer"
        matTooltip="Close viewer"
      >
        <mat-icon aria-hidden="true">close</mat-icon>
      </button>
    </div>

    <mat-dialog-content class="receipt-viewer-content">
      @if (isPreviewLoading() && previewError() === null) {
        <div class="preview-loading" role="status" aria-live="polite">
          <mat-spinner [diameter]="32" />
          <span>Loading receipt preview...</span>
        </div>
      }

      @if (previewError(); as errorMessage) {
        <div class="unsupported-box" role="alert">
          <mat-icon class="unsupported-icon" aria-hidden="true">error_outline</mat-icon>
          <p class="unsupported-message">{{ errorMessage }}</p>
          <div class="fallback-actions">
            <button mat-flat-button color="primary" type="button" (click)="downloadReceipt()">
              <mat-icon aria-hidden="true">download</mat-icon>
              Download Receipt
            </button>
            <button
              mat-stroked-button
              type="button"
              [disabled]="!objectUrl"
              (click)="openInNewTab()"
            >
              <mat-icon aria-hidden="true">open_in_new</mat-icon>
              Open in New Tab
            </button>
          </div>
        </div>
      } @else if (isPdf && safeUrl) {
        <iframe
          [src]="safeUrl"
          class="receipt-frame"
          title="Receipt PDF Preview"
          [hidden]="isPreviewLoading() || previewError() !== null"
          (load)="onPreviewLoaded()"
          (error)="onPreviewError()"
        ></iframe>
      } @else if (isImage && safeUrl) {
        <div
          class="receipt-image-container"
          [hidden]="isPreviewLoading() || previewError() !== null"
        >
          <img
            [src]="safeUrl"
            [alt]="data.fileName"
            class="receipt-preview-img"
            (load)="onPreviewLoaded()"
            (error)="onPreviewError()"
          />
        </div>
      } @else {
        <div class="unsupported-box">
          <mat-icon class="unsupported-icon" aria-hidden="true">description</mat-icon>
          <p class="unsupported-message">Preview is not directly viewable in the dialog.</p>
          <div class="fallback-actions">
            <button mat-flat-button color="primary" type="button" (click)="downloadReceipt()">
              <mat-icon aria-hidden="true">download</mat-icon>
              Download Receipt
            </button>
            <button
              mat-stroked-button
              type="button"
              [disabled]="!objectUrl"
              (click)="openInNewTab()"
            >
              <mat-icon aria-hidden="true">open_in_new</mat-icon>
              Open in New Tab
            </button>
          </div>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="receipt-viewer-actions">
      <button mat-stroked-button type="button" (click)="downloadReceipt()">
        <mat-icon aria-hidden="true">download</mat-icon>
        Download Receipt
      </button>
      <button mat-button type="button" [disabled]="!objectUrl" (click)="openInNewTab()">
        <mat-icon aria-hidden="true">open_in_new</mat-icon>
        Open in New Tab
      </button>
      <button mat-flat-button color="primary" type="button" mat-dialog-close>
        Close Viewer
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      max-height: 90vh;
    }

    .receipt-viewer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--tms-space-3) var(--tms-space-4);
      border-bottom: 1px solid var(--tms-border-subtle);
      background-color: var(--tms-bg-surface);

      .title-wrap {
        display: flex;
        align-items: center;
        gap: var(--tms-space-2);
        overflow: hidden;
      }

      .header-icon {
        color: var(--tms-nav-active-fg);
        flex-shrink: 0;
      }

      .viewer-title {
        margin: 0;
        padding: 0;
        font-size: 1.25rem;
        font-weight: 600;
        line-height: 1.2;
        color: var(--tms-text-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .receipt-viewer-content {
      padding: var(--tms-space-4);
      min-width: 320px;
      min-height: 280px;
      max-height: 72vh;
      overflow: auto;
      display: flex;
      justify-content: center;
      align-items: center;
      background-color: var(--tms-bg-canvas);
    }

    .preview-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--tms-space-3);
      color: var(--tms-text-secondary);
      font-size: 0.875rem;
      font-weight: 400;
    }

    .receipt-frame {
      width: 100%;
      height: 68vh;
      min-width: 600px;
      border: 1px solid var(--tms-border-subtle);
      border-radius: var(--tms-radius-sm);
      background-color: var(--tms-bg-surface);
      box-shadow: var(--tms-shadow-sm);
    }

    .receipt-image-container {
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .receipt-preview-img {
      max-width: 100%;
      max-height: 68vh;
      object-fit: contain;
      border: 1px solid var(--tms-border-subtle);
      border-radius: var(--tms-radius-sm);
      box-shadow: var(--tms-shadow-sm);
      background-color: var(--tms-bg-surface);
    }

    .unsupported-box {
      text-align: center;
      padding: var(--tms-space-8);
      background-color: var(--tms-bg-surface);
      border: 1px solid var(--tms-border-subtle);
      border-radius: var(--tms-radius-md);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--tms-space-3);

      .unsupported-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
        color: var(--tms-text-muted);
      }

      .unsupported-message {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 400;
        color: var(--tms-text-secondary);
      }
    }

    .fallback-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--tms-space-2);
    }

    .receipt-viewer-actions {
      padding: var(--tms-space-3) var(--tms-space-4);
      border-top: 1px solid var(--tms-border-subtle);
      background-color: var(--tms-bg-surface);
      gap: var(--tms-space-2);
    }

    @media (max-width: 767.98px) {
      .close-viewer-btn {
        min-width: 44px;
        min-height: 44px;
      }
    }

    @media (max-width: 599.98px) {
      .receipt-frame {
        min-width: 0;
        width: 100%;
        height: 55vh;
      }
    }
  `,
})
export class ReceiptViewerDialog implements OnInit, OnDestroy {
  protected readonly data: ReceiptViewerDialogData = inject(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<ReceiptViewerDialog>);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly isPreviewLoading = signal(false);
  protected readonly previewError = signal<string | null>(null);

  protected objectUrl: string | null = null;
  protected safeUrl: SafeResourceUrl | null = null;
  protected isPdf = false;
  protected isImage = false;

  ngOnInit(): void {
    const ext = this.data.fileName.toLowerCase();
    this.isPdf = ext.endsWith('.pdf') || this.data.blob.type === 'application/pdf';
    this.isImage =
      ext.endsWith('.jpg') ||
      ext.endsWith('.jpeg') ||
      ext.endsWith('.png') ||
      ext.endsWith('.webp') ||
      this.data.blob.type.startsWith('image/');

    if (this.data.blob.size === 0) {
      this.previewError.set('Unable to render an inline preview for this file.');
      this.isPreviewLoading.set(false);
      return;
    }

    try {
      this.objectUrl = URL.createObjectURL(this.data.blob);
      this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl);
      this.isPreviewLoading.set(this.isPdf || this.isImage);
    } catch {
      this.objectUrl = null;
      this.safeUrl = null;
      this.previewError.set('Unable to render an inline preview for this file.');
      this.isPreviewLoading.set(false);
    }
  }

  ngOnDestroy(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  protected onPreviewLoaded(): void {
    this.isPreviewLoading.set(false);
  }

  protected onPreviewError(): void {
    this.isPreviewLoading.set(false);
    this.previewError.set('Unable to render an inline preview for this file.');
  }

  protected downloadReceipt(): void {
    triggerBlobDownload(this.data.blob, this.data.fileName);
  }

  protected openInNewTab(): void {
    if (this.objectUrl) {
      window.open(this.objectUrl, '_blank', 'noopener,noreferrer');
    }
  }
}
