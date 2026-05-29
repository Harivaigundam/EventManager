import { Component } from '@angular/core';
import {
  animate,
  style,
  transition,
  trigger
} from '@angular/animations';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  animations: [
    trigger('routeAnimations', [
      transition('* <=> *', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate(
          '280ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)' })
        )
      ])
    ])
  ]
})
export class AppComponent {
  title = 'Event Attendance';

  prepareRoute(outlet: {
    isActivated?: boolean;
    activatedRouteData?: { animation?: string };
  }): string | null {
    if (!outlet?.isActivated) {
      return null;
    }
    return outlet.activatedRouteData?.['animation'] ?? null;
  }
}
