/**
 * Barcode / QR Scanner Native Service Abstraction
 */

export interface ScanEvent {
  rawPayload: string;
  scannerType: 'HID_KEYBOARD' | 'SERIAL' | 'CAMERA';
  timestamp: string;
}

export interface IScannerService {
  startListening(onScan: (event: ScanEvent) => void): void;
  stopListening(): void;
  isAvailable(): boolean;
}

export class KeyboardHidScannerService implements IScannerService {
  private listener: ((event: ScanEvent) => void) | null = null;
  private keydownHandler: ((event: KeyboardEvent) => void) | null = null;
  private buffer = '';
  private lastKeyTimestamp = 0;

  public startListening(onScan: (event: ScanEvent) => void): void {
    this.stopListening();
    this.listener = onScan;

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      this.keydownHandler = (event: KeyboardEvent) => {
        if (event.ctrlKey || event.altKey || event.metaKey) {
          return;
        }
        const now = Date.now();
        if (now - this.lastKeyTimestamp > 150) {
          this.buffer = '';
        }
        this.lastKeyTimestamp = now;

        if (event.key === 'Enter') {
          const payload = this.buffer.trim();
          this.buffer = '';
          if (payload.length >= 4 && this.listener) {
            this.listener({
              rawPayload: payload,
              scannerType: 'HID_KEYBOARD',
              timestamp: new Date().toISOString(),
            });
          }
          return;
        }

        if (event.key.length === 1) {
          this.buffer += event.key;
        }
      };
      window.addEventListener('keydown', this.keydownHandler);
    }
  }

  public stopListening(): void {
    if (
      this.keydownHandler &&
      typeof window !== 'undefined' &&
      typeof window.removeEventListener === 'function'
    ) {
      window.removeEventListener('keydown', this.keydownHandler);
    }
    this.keydownHandler = null;
    this.buffer = '';
    this.listener = null;
  }

  public isAvailable(): boolean {
    return true;
  }

  public simulateScan(rawPayload: string): void {
    if (this.listener) {
      this.listener({
        rawPayload,
        scannerType: 'HID_KEYBOARD',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
