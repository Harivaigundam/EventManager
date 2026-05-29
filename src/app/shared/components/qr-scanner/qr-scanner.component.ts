import {
  Component,
  EventEmitter,
  Output,
  OnDestroy,
  OnInit
} from '@angular/core';
import { BarcodeFormat } from '@zxing/library';

@Component({
  selector: 'app-qr-scanner',
  templateUrl: './qr-scanner.component.html',
  styleUrls: ['./qr-scanner.component.scss']
})
export class QrScannerComponent implements OnInit, OnDestroy {
  @Output() scanned = new EventEmitter<string>();
  @Output() closed = new EventEmitter<void>();

  allowedFormats: BarcodeFormat[] = [BarcodeFormat.QR_CODE];
  hasPermission = false;
  hasDevices = false;
  scannerEnabled = true;
  permissionDenied = false;
  errorMessage = '';
  torchAvailable = false;
  torchEnabled = false;

  ngOnInit(): void {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          this.hasPermission = true;
          stream.getTracks().forEach((t) => t.stop());
        })
        .catch(() => {
          this.permissionDenied = true;
          this.hasPermission = false;
        });
    }
  }

  onCodeResult(result: string): void {
    if (!result || !this.scannerEnabled) {
      return;
    }
    this.scannerEnabled = false;
    this.scanned.emit(result.trim());
  }

  onHasDevices(value: boolean): void {
    this.hasDevices = value;
  }

  onPermissionResponse(value: boolean): void {
    this.hasPermission = value;
    this.permissionDenied = !value;
  }

  onTorchCompatible(value: boolean): void {
    this.torchAvailable = value;
  }

  toggleTorch(): void {
    if (this.torchAvailable) {
      this.torchEnabled = !this.torchEnabled;
    }
  }

  close(): void {
    this.scannerEnabled = false;
    this.closed.emit();
  }

  ngOnDestroy(): void {
    this.scannerEnabled = false;
  }
}
