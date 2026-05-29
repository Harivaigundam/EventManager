import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Data } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, takeUntil } from 'rxjs';

import { SheetsService } from '../../../core/services/sheets.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-event-entry',
  templateUrl: './event-entry.component.html',
  styleUrls: ['./event-entry.component.scss']
})
export class EventEntryComponent implements OnInit, OnDestroy {
  eventId = '';
  eventLabel = '';
  icon = 'event';
  color = '#00D4AA';

  showScanner = false;
  loadingUser = false;
  confirming = false;

  scannedQrId = '';
  user: User | null = null;
  errorMessage = '';

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private sheets: SheetsService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.route.data.pipe(takeUntil(this.destroy$)).subscribe((data: Data) => {
      this.eventId = (data['eventId'] as string) || '';
      this.eventLabel = (data['eventLabel'] as string) || this.eventId;
      this.icon = (data['icon'] as string) || 'event';
      this.color = (data['color'] as string) || '#00D4AA';
      this.reset();
    });
  }

  reset(): void {
    this.user = null;
    this.scannedQrId = '';
    this.errorMessage = '';
    this.loadingUser = false;
    this.confirming = false;
    this.showScanner = false;
  }

  openScanner(): void {
    this.errorMessage = '';
    this.showScanner = true;
  }

  onScannerClosed(): void {
    this.showScanner = false;
  }

  onScanned(qrId: string): void {
    this.showScanner = false;
    this.scannedQrId = qrId;
    this.loadingUser = true;
    this.user = null;
    this.errorMessage = '';

    this.sheets
      .getUserByQrId(qrId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingUser = false;
          if (res?.success && res.user) {
            this.user = res.user;
          } else {
            this.errorMessage =
              res?.error ||
              'This QR is not registered. Ask them to register first.';
          }
        },
        error: (err) => {
          this.loadingUser = false;
          this.errorMessage =
            err?.message || 'Could not fetch user. Try again.';
        }
      });
  }

  confirmEntry(): void {
    if (!this.user || this.confirming) {
      return;
    }

    this.confirming = true;
    const { qrId, name } = this.user;

    this.sheets
      .addEventEntry(qrId, name, this.eventId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.confirming = false;
          if (res?.success) {
            this.snack.open(
              `Entry recorded for ${name} — ${this.eventLabel} ✓`,
              'OK',
              { duration: 3000, panelClass: ['success-snack'] }
            );
            this.reset();
          } else {
            this.snack.open(
              res?.error || 'Failed to record entry. Try again.',
              'OK',
              { duration: 3000, panelClass: ['error-snack'] }
            );
          }
        },
        error: (err) => {
          this.confirming = false;
          this.snack.open(
            err?.message || 'Network error. Please retry.',
            'OK',
            { duration: 3000, panelClass: ['error-snack'] }
          );
        }
      });
  }

  get initials(): string {
    if (!this.user?.name) {
      return '?';
    }
    return this.user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
