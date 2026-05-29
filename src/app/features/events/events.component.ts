import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { MatSidenav } from '@angular/material/sidenav';
import { NavigationEnd, Router } from '@angular/router';
import { Subject, filter, takeUntil } from 'rxjs';

import { EVENT_LIST, EventCategory } from '../../core/models/event.model';

interface EventNavItem extends EventCategory {
  route: string;
}

@Component({
  selector: 'app-events',
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit, OnDestroy {
  @ViewChild('sidenav') sidenav?: MatSidenav;

  navItems: EventNavItem[] = EVENT_LIST.map((e) => ({
    ...e,
    route: this.toRoute(e.id)
  }));

  isMobile = false;
  sidenavMode: 'over' | 'side' = 'over';
  opened = false;

  private destroy$ = new Subject<void>();

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.updateMode();

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (this.isMobile && this.sidenav?.opened) {
          void this.sidenav.close();
        }
      });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateMode();
  }

  private updateMode(): void {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1024;
    this.isMobile = w < 768;
    this.sidenavMode = this.isMobile ? 'over' : 'side';
    this.opened = !this.isMobile;
  }

  private toRoute(id: string): string {
    return id.toLowerCase().replace(/\s+/g, '-');
  }

  toggle(): void {
    this.sidenav?.toggle();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
