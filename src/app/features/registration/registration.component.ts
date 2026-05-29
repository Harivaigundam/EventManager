import { Component, OnDestroy } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators
} from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';

import { SheetsService } from '../../core/services/sheets.service';

@Component({
  selector: 'app-registration',
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.scss']
})
export class RegistrationComponent implements OnDestroy {
  form: FormGroup;
  showScanner = false;
  submitting = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private sheets: SheetsService,
    private snack: MatSnackBar
  ) {
    this.form = this.fb.group({
      qrId: [{ value: '', disabled: true }, [Validators.required]],
      name: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  openScanner(): void {
    this.showScanner = true;
  }

  onScanned(qrId: string): void {
    this.showScanner = false;
    this.form.patchValue({ qrId });
    this.snack.open(`QR detected: ${qrId}`, 'OK', {
      duration: 1800,
      panelClass: ['info-snack']
    });
  }

  onScannerClosed(): void {
    this.showScanner = false;
  }

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    const qrId: string = this.form.getRawValue().qrId;
    const name: string = (this.form.value.name || '').trim();

    if (!qrId) {
      this.snack.open('Please scan your QR first', 'OK', {
        duration: 2200,
        panelClass: ['error-snack']
      });
      return;
    }

    this.submitting = true;

    this.sheets
      .registerUser(qrId, name)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.submitting = false;
          if (res?.success) {
            this.snack.open(
              `Welcome, ${name}! Registered successfully ✓`,
              'OK',
              { duration: 3000, panelClass: ['success-snack'] }
            );
            this.form.reset();
            this.form.get('qrId')?.disable();
          } else {
            const msg =
              res?.error?.toLowerCase().includes('already')
                ? 'This QR is already registered'
                : res?.error || 'Registration failed. Try again.';
            this.snack.open(msg, 'OK', {
              duration: 3000,
              panelClass: ['error-snack']
            });
          }
        },
        error: (err) => {
          this.submitting = false;
          this.snack.open(
            err?.message || 'Network error. Please try again.',
            'OK',
            { duration: 3000, panelClass: ['error-snack'] }
          );
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
