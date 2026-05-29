You are an expert Angular developer. Build a full Angular mobile-first web application using AppModule architecture (NO standalone components). The app is a QR-based Event Attendance System with 3 pages. Use Angular Material + CDK throughout. Below are the complete specifications.

---

## TECH STACK
- Angular 17 (AppModule-based, NOT standalone)
- Angular Material + Angular CDK
- Angular Router with lazy-loaded feature modules
- @zxing/ngx-scanner for QR scanning
- Google Apps Script Web App as backend (NO Google Sheets API key needed — all free)
- SCSS for all styles
- Angular Animations for page transitions
- Mobile-first responsive design (target: 375–430px width)

---

## BACKEND — GOOGLE APPS SCRIPT WEB APP

The backend is a deployed Google Apps Script Web App. All data reads/writes go through this single URL using GET and POST requests.

### Web App URL (store in environment.ts):
```ts
export const environment = {
  production: false,
  webAppUrl: 'https://script.google.com/macros/s/AKfycbx3qeYnUN_fgur7ofcaeVJfbI0L8iMpkXLdmdYRoHX_hpYME0x92usya57KcPAOsdreWg/exec'
};
```

### API Contract

#### GET Requests (use HttpClient with params):

```
GET {webAppUrl}?action=getUser&qrId=QR123
→ { success: true, user: { qrId, name, events: string[], registeredAt } }

GET {webAppUrl}?action=getEvents&qrId=QR123
→ { success: true, events: [{ qrId, name, eventName, timestamp }], count: number }

GET {webAppUrl}?action=ping
→ { status: 'ok', message: 'Web App is running!' }
```

#### POST Requests (use HttpClient POST with JSON body):

```
POST {webAppUrl}
Body: { action: 'registerUser', qrId: string, name: string }
→ { success: true, message: string, data: { qrId, name, events: [], registeredAt } }
   OR { success: false, error: 'User with this QR ID already registered' }

POST {webAppUrl}
Body: { action: 'addEventEntry', qrId: string, name: string, eventName: string }
→ { success: true, message: string, data: { qrId, name, eventName, timestamp } }

POST {webAppUrl}
Body: { action: 'updateUserEvents', qrId: string, eventName: string }
→ { success: true, events: string[] }
```

### IMPORTANT HTTP NOTE:
Google Apps Script blocks CORS preflight on some methods. Use `no-cors` is NOT needed — the script already sets CORS headers. However, use `text` responseType and parse JSON manually as a workaround if CORS issues appear:

```ts
this.http.post(url, body, { responseType: 'text' })
  .pipe(map(res => JSON.parse(res)))
```

---

## DATA MODELS (core/models/)

### user.model.ts
```ts
export interface User {
  qrId: string;
  name: string;
  events: string[];
  registeredAt?: string;
}
```

### event.model.ts
```ts
export interface EventEntry {
  qrId: string;
  name: string;
  eventName: string;
  timestamp: string;
}

export interface EventCategory {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export const EVENT_LIST: EventCategory[] = [
  { id: 'Pot Creation', label: 'Pot Creation', icon: 'emoji_nature',  color: '#E67E22' },
  { id: 'Music',        label: 'Music',         icon: 'music_note',   color: '#8E44AD' },
  { id: 'Dance',        label: 'Dance',          icon: 'celebration',  color: '#E91E63' },
];
```

---

## PROJECT STRUCTURE

```
src/
├── app/
│   ├── app.module.ts
│   ├── app-routing.module.ts
│   ├── app.component.ts / .html / .scss
│   ├── core/
│   │   ├── services/
│   │   │   └── sheets.service.ts     ← All HTTP calls to Web App
│   │   └── models/
│   │       ├── user.model.ts
│   │       └── event.model.ts
│   ├── shared/
│   │   ├── shared.module.ts
│   │   └── components/
│   │       └── qr-scanner/
│   │           ├── qr-scanner.component.ts
│   │           ├── qr-scanner.component.html
│   │           └── qr-scanner.component.scss
│   └── features/
│       ├── registration/
│       │   ├── registration.module.ts
│       │   ├── registration-routing.module.ts
│       │   └── registration.component.ts / .html / .scss
│       ├── events/
│       │   ├── events.module.ts
│       │   ├── events-routing.module.ts
│       │   ├── events.component.ts / .html / .scss     ← Sidenav shell
│       │   └── event-entry/
│       │       └── event-entry.component.ts / .html / .scss
│       └── profile/
│           ├── profile.module.ts
│           ├── profile-routing.module.ts
│           └── profile.component.ts / .html / .scss
├── environments/
│   ├── environment.ts
│   └── environment.prod.ts
└── styles.scss
```

---

## SHEETS SERVICE (core/services/sheets.service.ts)

```ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { EventEntry } from '../models/event.model';

@Injectable({ providedIn: 'root' })
export class SheetsService {
  private url = environment.webAppUrl;

  constructor(private http: HttpClient) {}

  // POST helper — parse text response as JSON (CORS-safe)
  private post<T>(body: object): Observable<T> {
    return this.http.post(this.url, body, { responseType: 'text' })
      .pipe(map(res => JSON.parse(res) as T));
  }

  // GET helper — parse text response as JSON (CORS-safe)
  private get<T>(params: { [key: string]: string }): Observable<T> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([k, v]) => httpParams = httpParams.set(k, v));
    return this.http.get(this.url, { params: httpParams, responseType: 'text' })
      .pipe(map(res => JSON.parse(res) as T));
  }

  registerUser(qrId: string, name: string): Observable<any> {
    return this.post({ action: 'registerUser', qrId, name });
  }

  addEventEntry(qrId: string, name: string, eventName: string): Observable<any> {
    return this.post({ action: 'addEventEntry', qrId, name, eventName });
  }

  updateUserEvents(qrId: string, eventName: string): Observable<any> {
    return this.post({ action: 'updateUserEvents', qrId, eventName });
  }

  getUserByQrId(qrId: string): Observable<{ success: boolean; user?: User; error?: string }> {
    return this.get({ action: 'getUser', qrId });
  }

  getEventsByQrId(qrId: string): Observable<{ success: boolean; events: EventEntry[]; count: number }> {
    return this.get({ action: 'getEvents', qrId });
  }
}
```

---

## SHARED QR SCANNER COMPONENT (shared/components/qr-scanner/)

```ts
@Component({
  selector: 'app-qr-scanner',
  template: `...`
})
export class QrScannerComponent implements OnDestroy {
  @Output() scanned = new EventEmitter<string>();
  @Output() closed = new EventEmitter<void>();
  
  hasPermission = false;
  scannerEnabled = true;

  onCodeResult(result: string) {
    this.scannerEnabled = false;
    this.scanned.emit(result);
  }

  close() {
    this.scannerEnabled = false;
    this.closed.emit();
  }

  ngOnDestroy() {
    this.scannerEnabled = false;
  }
}
```

### QR Scanner Template:
- Full-screen fixed overlay (z-index: 9999) with dark semi-transparent background
- ZXing scanner centered (`<zxing-scanner>`)
- Corner bracket lines (pure CSS, no images) forming a scanning frame
- "Point camera at QR code" instruction text
- Close button (X) in top-right corner
- Animated scanning line (CSS keyframes, moves top to bottom)

### QR Scanner SCSS:
```scss
.scanner-overlay {
  position: fixed; inset: 0; z-index: 9999;
  background: rgba(0,0,0,0.92);
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
}

.scan-frame {
  width: 260px; height: 260px;
  position: relative;
  &::before, &::after { /* corner brackets via CSS */ }
}

.scan-line {
  animation: scanMove 2s linear infinite;
}

@keyframes scanMove {
  0% { top: 0; } 100% { top: 100%; }
}
```

---

## PAGE 1 — REGISTRATION (/registration)

### Flow:
1. Screen shows registration card
2. Tap "Scan QR" FAB → QR scanner overlay opens
3. Scan QR → `qrId` field auto-fills (read-only)
4. User types their Name
5. Tap "Register" → calls `sheetsService.registerUser(qrId, name)`
6. Success: MatSnackBar "Welcome, [Name]! Registered successfully ✓"
7. Error (duplicate): MatSnackBar "This QR is already registered"
8. Loading spinner on button during API call

### UI Design:
- Full-height page with deep navy gradient background (`#0A0F1C` → `#0D2137`)
- Centered frosted glass card: `background: rgba(255,255,255,0.06); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.1); border-radius: 24px`
- App logo / icon at top of card (use mat-icon 'qr_code_scanner' at 64px with teal color)
- Title: "Event Registration" in white
- Subtitle: "Scan your QR code to register" in muted gray
- mat-form-field (outline appearance, dark theme) for QR ID (disabled) and Name
- Large FAB with camera icon + pulsing ring animation
- "Register" mat-raised-button (teal background)

---

## PAGE 2 — EVENTS (/events)

### Layout:
```
┌──────────────────────────────────┐
│  [☰] Events             [header] │  ← mat-toolbar
├──────┬───────────────────────────┤
│ Pot  │                           │
│ Crtn │   Event Entry Content     │  ← mat-sidenav-container
│ Musc │                           │
│ Danc │                           │
└──────┴───────────────────────────┘
│        [bottom nav]               │
└──────────────────────────────────┘
```

- `mat-sidenav` mode="over" on mobile (< 768px), mode="side" on desktop
- Sidenav width: 220px
- Each nav item: mat-icon + label + routerLinkActive highlight

### Events Routes (events-routing.module.ts):
```ts
{
  path: '',
  component: EventsComponent,
  children: [
    { path: '', redirectTo: 'pot-creation', pathMatch: 'full' },
    { path: 'pot-creation', component: EventEntryComponent, data: { eventId: 'Pot Creation', eventLabel: 'Pot Creation', icon: 'emoji_nature' } },
    { path: 'music',        component: EventEntryComponent, data: { eventId: 'Music',        eventLabel: 'Music',        icon: 'music_note' } },
    { path: 'dance',        component: EventEntryComponent, data: { eventId: 'Dance',        eventLabel: 'Dance',        icon: 'celebration' } },
  ]
}
```

### EventEntryComponent (shared for all events):
- Reads `eventId` and `eventLabel` from `ActivatedRoute.snapshot.data`
- Shows event icon + title at top
- "Scan Participant QR" button → opens QrScannerComponent
- On scan: calls `sheetsService.getUserByQrId(scannedQrId)`
- Preview card shows: Name, QR ID, Event name (fetched from main sheet)
- "Confirm Entry" button → calls `sheetsService.addEventEntry(qrId, name, eventName)`
  - This writes to EventEntries sheet AND updates UserAttendance EVENTS column
- Success snackbar: "Entry recorded for [Name] — [Event] ✓"
- Reset button to scan another participant

### EventEntryComponent UI:
- White card with event color accent border on left (4px solid)
- Scanned user preview: avatar circle with initials + name + QR ID chip
- Confirm button with mat-icon check + event color background

---

## PAGE 3 — PROFILE (/profile)

### Flow:
1. User taps "Scan My QR" button
2. QR scanner opens → scan → get qrId
3. `sheetsService.getUserByQrId(qrId)` — get user details
4. `sheetsService.getEventsByQrId(qrId)` — get event history
5. Display profile card with all info
6. If not found: error state with message

### UI Design (dark premium — charcoal + gold):
- Background: `#111318` (near black)
- Profile card: `#1C2028` background, gold accent border top (4px)
- Avatar circle: large (80px), initials in gold color
- Name in white 24px, QR ID in small muted chip below
- "Events Participated" section title in gold
- Each event as a card/badge with:
  - Event icon (mat-icon)
  - Event name
  - Timestamp (formatted: "12 May 2025, 3:45 PM")
  - Color-coded by event type
- Empty state: centered icon + "No events participated yet"
- Entrance animation: cards slide up with staggered delay

### Animations:
```ts
// In profile.component.ts
animations: [
  trigger('cardEnter', [
    transition(':enter', [
      style({ opacity: 0, transform: 'translateY(30px)' }),
      animate('400ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
    ])
  ]),
  trigger('listStagger', [
    transition('* => *', [
      query(':enter', stagger(100, [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]), { optional: true })
    ])
  ])
]
```

---

## BOTTOM NAVIGATION (app.component)

Fixed at bottom, always visible:
```html
<nav class="bottom-nav">
  <a routerLink="/registration" routerLinkActive="active">
    <mat-icon>person_add</mat-icon>
    <span>Register</span>
  </a>
  <a routerLink="/events" routerLinkActive="active">
    <mat-icon>event</mat-icon>
    <span>Events</span>
  </a>
  <a routerLink="/profile" routerLinkActive="active">
    <mat-icon>qr_code_scanner</mat-icon>
    <span>My Profile</span>
  </a>
</nav>
```

### Bottom Nav SCSS:
```scss
.bottom-nav {
  position: fixed; bottom: 0; left: 0; right: 0;
  height: 64px;
  background: #0D1117;
  border-top: 1px solid rgba(255,255,255,0.08);
  display: flex; align-items: center;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 1000;

  a {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    gap: 2px; color: rgba(255,255,255,0.4);
    text-decoration: none; font-size: 11px;
    transition: color 0.2s;

    mat-icon { font-size: 22px; width: 22px; height: 22px; }

    &.active { color: #00D4AA; }
  }
}
```

---

## GLOBAL STYLES (styles.scss)

```scss
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=DM+Sans:wght@400;500&display=swap');

:root {
  --primary: #0A0F1C;
  --accent: #00D4AA;
  --gold: #F5A623;
  --surface: rgba(255,255,255,0.06);
  --text-primary: #FFFFFF;
  --text-secondary: rgba(255,255,255,0.55);
  --success: #48BB78;
  --error: #FC8181;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: 'DM Sans', sans-serif;
  background: #0A0F1C;
  color: #FFFFFF;
  min-height: 100vh;
  overflow-x: hidden;
  padding-bottom: 64px; // for bottom nav
}

h1, h2, h3, h4 { font-family: 'Outfit', sans-serif; }

.mat-mdc-snack-bar-container {
  &.success-snack { --mdc-snackbar-container-color: #48BB78; }
  &.error-snack   { --mdc-snackbar-container-color: #FC8181; }
}
```

---

## APP.MODULE.TS — ALL IMPORTS

```ts
@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    AppRoutingModule,
    MatSnackBarModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    SharedModule,
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
```

---

## SHARED.MODULE.TS — EXPORTS

Export these for use in feature modules:
- MatCardModule, MatFormFieldModule, MatInputModule
- MatToolbarModule, MatSidenavModule, MatListModule
- MatChipsModule, MatBadgeModule, MatDividerModule
- MatProgressBarModule, MatTooltipModule
- ZXingScannerModule
- QrScannerComponent
- ReactiveFormsModule, CommonModule

---

## ROUTING (app-routing.module.ts)

```ts
const routes: Routes = [
  { path: '', redirectTo: 'registration', pathMatch: 'full' },
  {
    path: 'registration',
    loadChildren: () => import('./features/registration/registration.module').then(m => m.RegistrationModule)
  },
  {
    path: 'events',
    loadChildren: () => import('./features/events/events.module').then(m => m.EventsModule)
  },
  {
    path: 'profile',
    loadChildren: () => import('./features/profile/profile.module').then(m => m.ProfileModule)
  },
  { path: '**', redirectTo: 'registration' }
];
```

---

## PAGE TRANSITION ANIMATIONS (app.component.ts)

```ts
@Component({
  animations: [
    trigger('routeAnimations', [
      transition('* <=> *', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate('280ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
```

```html
<!-- app.component.html -->
<div [@routeAnimations]="outlet.activatedRouteData">
  <router-outlet #outlet="outlet"></router-outlet>
</div>
<nav class="bottom-nav">...</nav>
```

---

## PACKAGE.JSON — ADDITIONAL DEPENDENCIES

Add to dependencies:
```json
"@zxing/ngx-scanner": "^0.18.0",
"@angular/material": "^17.3.0",
"@angular/cdk": "^17.3.0",
"@angular/animations": "^17.3.0"
```

---

## ADDITIONAL REQUIREMENTS

1. All forms use `ReactiveFormsModule` with validators (`Validators.required`)
2. Every API call: disable submit button while loading, show `mat-progress-spinner`
3. HTTP errors caught with `.pipe(catchError(...))`, shown via MatSnackBar
4. Camera permission denied: show a friendly message card instead of crashing
5. Add `README.md` with:
   - How to set up Google Apps Script (paste code, deploy as Web App)
   - Run: `npm install` then `ng serve`
   - Build: `ng build --configuration=production`
6. `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` in index.html
7. `<meta name="theme-color" content="#0A0F1C">` in index.html
8. All mat-form-fields use `appearance="outline"` with custom dark theme overrides
9. All icons from Angular Material Icons font (already included with Angular Material)

---

## GENERATE ALL FILES COMPLETELY

Do not truncate or use placeholder comments like `// ... rest of code`. Write every file in full.

Generation order:
1. package.json
2. angular.json (add Google Fonts to styles)
3. src/environments/environment.ts and environment.prod.ts
4. src/styles.scss
5. src/index.html
6. src/app/app.module.ts
7. src/app/app-routing.module.ts
8. src/app/app.component.ts + .html + .scss
9. src/app/core/models/user.model.ts + event.model.ts
10. src/app/core/services/sheets.service.ts
11. src/app/shared/shared.module.ts
12. src/app/shared/components/qr-scanner/ (all files)
13. src/app/features/registration/ (all files)
14. src/app/features/events/ (all files including event-entry)
15. src/app/features/profile/ (all files)
