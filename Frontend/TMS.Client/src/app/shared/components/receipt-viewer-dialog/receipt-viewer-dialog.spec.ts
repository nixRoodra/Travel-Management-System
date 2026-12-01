import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
  ReceiptViewerDialog,
  ReceiptViewerDialogData,
} from './receipt-viewer-dialog';

describe('ReceiptViewerDialog', () => {
  const samplePdfData: ReceiptViewerDialogData = {
    fileName: 'ticket.pdf',
    blob: new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }),
  };

  const sampleImageData: ReceiptViewerDialogData = {
    fileName: 'receipt.png',
    blob: new Blob(['fake-image-bytes'], { type: 'image/png' }),
  };

  function setup(data: ReceiptViewerDialogData) {
    const dialogRefSpy = { close: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ReceiptViewerDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    });

    const fixture = TestBed.createComponent(ReceiptViewerDialog);
    fixture.detectChanges();
    return { fixture, dialogRefSpy };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders iframe for PDF receipts and clears loading indicator on load', () => {
    const { fixture } = setup(samplePdfData);
    const iframe = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement;
    expect(iframe).toBeTruthy();

    expect(fixture.nativeElement.querySelector('.preview-loading')).toBeTruthy();

    iframe.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.preview-loading')).toBeNull();
    expect(iframe.hidden).toBe(false);

    const title = fixture.nativeElement.querySelector('.viewer-title');
    expect(title.textContent).toContain('ticket.pdf');
  });

  it('renders preview image for image receipts and clears loading indicator on load', () => {
    const { fixture } = setup(sampleImageData);
    const img = fixture.nativeElement.querySelector('img.receipt-preview-img') as HTMLImageElement;
    expect(img).toBeTruthy();

    expect(fixture.nativeElement.querySelector('.preview-loading')).toBeTruthy();

    img.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.preview-loading')).toBeNull();

    const title = fixture.nativeElement.querySelector('.viewer-title');
    expect(title.textContent).toContain('receipt.png');
  });

  it('shows error fallback without iframe or img when blob is empty', () => {
    const { fixture } = setup({
      fileName: 'empty.pdf',
      blob: new Blob([], { type: 'application/pdf' }),
    });

    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    expect(fixture.nativeElement.querySelector('img.receipt-preview-img')).toBeNull();

    const alertBox = fixture.nativeElement.querySelector('.unsupported-box[role="alert"]');
    expect(alertBox?.textContent).toContain('Unable to render an inline preview for this file.');
  });

  it('reveals fallback error card with Download Receipt and Open in New Tab on image error', () => {
    const { fixture } = setup(sampleImageData);
    const img = fixture.nativeElement.querySelector('img.receipt-preview-img') as HTMLImageElement;

    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    const alertBox = fixture.nativeElement.querySelector('.unsupported-box[role="alert"]');
    expect(alertBox?.textContent).toContain('Unable to render an inline preview for this file.');
    expect(alertBox?.textContent).toContain('Download Receipt');
    expect(alertBox?.textContent).toContain('Open in New Tab');
  });

  it('opens new tab with noopener,noreferrer when Open in New Tab is clicked', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { fixture } = setup(sampleImageData);

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const openBtn = buttons.find((b) => b.textContent?.includes('Open in New Tab'));
    expect(openBtn).toBeTruthy();

    openBtn!.click();
    expect(openSpy).toHaveBeenCalledWith(expect.any(String), '_blank', 'noopener,noreferrer');
  });

  it('triggers blob download when Download Receipt is clicked', () => {
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-download-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const { fixture } = setup(sampleImageData);

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const downloadBtn = buttons.find((b) => b.textContent?.includes('Download Receipt'));
    expect(downloadBtn).toBeTruthy();

    downloadBtn!.click();

    expect(createSpy).toHaveBeenCalledWith(sampleImageData.blob);
    expect(anchorClickSpy).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-download-url');
  });

  it('renders Close Viewer footer action and revokes objectUrl on destroy', () => {
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const { fixture } = setup(sampleImageData);

    const actionsText = fixture.nativeElement.querySelector('.receipt-viewer-actions')?.textContent;
    expect(actionsText).toContain('Close Viewer');

    fixture.destroy();
    expect(revokeSpy).toHaveBeenCalled();
  });
});
