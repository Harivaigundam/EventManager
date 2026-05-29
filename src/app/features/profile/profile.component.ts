import { Component, OnDestroy } from '@angular/core';
import {
  animate,
  query,
  stagger,
  style,
  transition,
  trigger
} from '@angular/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, forkJoin, takeUntil } from 'rxjs';

import { SheetsService } from '../../core/services/sheets.service';
import { User } from '../../core/models/user.model';
import {
  EVENT_LIST,
  EventCategory,
  EventEntry
} from '../../core/models/event.model';

interface DecoratedEvent extends EventEntry {
  icon: string;
  color: string;
  formattedTimestamp: string;
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  animations: [
    trigger('cardEnter', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate(
          '400ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)' })
        )
      ])
    ]),
    trigger('listStagger', [
      transition('* => *', [
        query(
          ':enter',
          [
            style({ opacity: 0, transform: 'translateY(20px)' }),
            stagger(100, [
              animate(
                '300ms ease-out',
                style({ opacity: 1, transform: 'translateY(0)' })
              )
            ])
          ],
          { optional: true }
        )
      ])
    ])
  ]
})
export class ProfileComponent implements OnDestroy {
  showScanner = false;
  loading = false;
  user: User | null = null;
  events: DecoratedEvent[] = [];
  errorMessage = '';
  scannedQrId = '';

  private destroy$ = new Subject<void>();
  private eventMap: Record<string, EventCategory> = EVENT_LIST.reduce(
    (acc, e) => {
      acc[e.id] = e;
      return acc;
    },
    {} as Record<string, EventCategory>
  );

  constructor(
    private sheets: SheetsService,
    private snack: MatSnackBar
  ) {}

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
    this.loading = true;
    this.user = null;
    this.events = [];
    this.errorMessage = '';

    forkJoin({
      userRes: this.sheets.getUserByQrId(qrId),
      eventsRes: this.sheets.getEventsByQrId(qrId)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ userRes, eventsRes }) => {
          this.loading = false;
          if (userRes?.success && userRes.user) {
            this.user = userRes.user;
          } else {
            this.errorMessage =
              userRes?.error ||
              'No profile found for this QR. Please register first.';
            return;
          }
          const list = eventsRes?.events || [];
          this.events = list
            .slice()
            .sort(
              (a, b) =>
                new Date(b.timestamp).getTime() -
                new Date(a.timestamp).getTime()
            )
            .map((e) => this.decorate(e));
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage =
            err?.message || 'Could not load profile. Try again.';
          this.snack.open(this.errorMessage, 'OK', {
            duration: 3000,
            panelClass: ['error-snack']
          });
        }
      });
  }

  reset(): void {
    this.user = null;
    this.events = [];
    this.errorMessage = '';
    this.scannedQrId = '';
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

  private decorate(e: EventEntry): DecoratedEvent {
    const meta = this.eventMap[e.eventName] || {
      id: e.eventName,
      label: e.eventName,
      icon: 'event',
      color: '#00D4AA'
    };
    return {
      ...e,
      icon: meta.icon,
      color: meta.color,
      formattedTimestamp: this.formatDate(e.timestamp)
    };
  }

  private formatDate(ts: string): string {
    const d = new Date(ts);
    if (isNaN(d.getTime())) {
      return ts;
    }
    const day = d.getDate();
    const month = d.toLocaleString('en-US', { month: 'short' });
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${day} ${month} ${year}, ${hours}:${minutes} ${ampm}`;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
