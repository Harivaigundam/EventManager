# QR Event Attendance — Angular 17

A mobile-first, QR-based Event Attendance System built with **Angular 17 (AppModule architecture, NO standalone components)**, **Angular Material + CDK**, **`@zxing/ngx-scanner`** for QR scanning, and a **Google Apps Script Web App** as the backend (no API keys, no costs).

The app has three pages:

1. **Registration** — Scan a QR, enter your name, register yourself.
2. **Events** — Sidenav with multiple event categories (Pot Creation, Music, Dance). Inside each, scan a participant's QR and record attendance.
3. **My Profile** — Scan your QR to see your details and the list of events you have attended.

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Run in dev mode

```bash
npm start
# or
ng serve
```

Open `http://localhost:4200` on your phone or desktop. For camera access on a real device, serve over HTTPS or use `http://localhost`.

### 3. Production build

```bash
npm run build:prod
# or
ng build --configuration=production
```

The optimized output is written to `dist/event-attendance-app/`.

---

## Backend — Google Apps Script Web App

The app talks to a Google Apps Script Web App through a single URL using `GET` and `POST`. No Google Sheets API key is needed.

The Web App URL is configured in:

- `src/environments/environment.ts`
- `src/environments/environment.prod.ts`

Replace `webAppUrl` with your own deployment if you create a new one.

### API contract

#### GET

```
GET {webAppUrl}?action=getUser&qrId=QR123
→ { success: true, user: { qrId, name, events: string[], registeredAt } }

GET {webAppUrl}?action=getEvents&qrId=QR123
→ { success: true, events: [{ qrId, name, eventName, timestamp }], count: number }

GET {webAppUrl}?action=ping
→ { status: 'ok', message: 'Web App is running!' }
```

#### POST (JSON body)

```
POST {webAppUrl}
Body: { action: 'registerUser', qrId, name }
→ { success: true,  message, data: { qrId, name, events: [], registeredAt } }
  OR { success: false, error: 'User with this QR ID already registered' }

POST {webAppUrl}
Body: { action: 'addEventEntry', qrId, name, eventName }
→ { success: true, message, data: { qrId, name, eventName, timestamp } }

POST {webAppUrl}
Body: { action: 'updateUserEvents', qrId, eventName }
→ { success: true, events: string[] }
```

### Setting up your own Google Apps Script

1. Open [https://script.google.com](https://script.google.com) and create a new project.
2. Create two Sheets in a Google Spreadsheet:
   - `UserAttendance` with headers: `qrId | name | events | registeredAt`
   - `EventEntries`   with headers: `qrId | name | eventName | timestamp`
3. Paste the sample script below into `Code.gs` and set `SHEET_ID` to your spreadsheet ID.
4. Click **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Copy the deployment URL and paste it into the `webAppUrl` property of both `environment.ts` files.

Minimal Apps Script reference (`Code.gs`):

```javascript
const SHEET_ID = 'YOUR_SPREADSHEET_ID';

function doGet(e) {
  const action = e.parameter.action;
  const qrId = e.parameter.qrId;

  if (action === 'ping') {
    return json({ status: 'ok', message: 'Web App is running!' });
  }
  if (action === 'getUser') return json(getUser(qrId));
  if (action === 'getEvents') return json(getEvents(qrId));
  return json({ success: false, error: 'Unknown action' });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  switch (body.action) {
    case 'registerUser':     return json(registerUser(body.qrId, body.name));
    case 'addEventEntry':    return json(addEventEntry(body.qrId, body.name, body.eventName));
    case 'updateUserEvents': return json(updateUserEvents(body.qrId, body.eventName));
  }
  return json({ success: false, error: 'Unknown action' });
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheet(name) {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
}

function registerUser(qrId, name) {
  const s = sheet('UserAttendance');
  const data = s.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === qrId) {
      return { success: false, error: 'User with this QR ID already registered' };
    }
  }
  const now = new Date().toISOString();
  s.appendRow([qrId, name, '', now]);
  return { success: true, message: 'Registered', data: { qrId, name, events: [], registeredAt: now } };
}

function addEventEntry(qrId, name, eventName) {
  const ts = new Date().toISOString();
  sheet('EventEntries').appendRow([qrId, name, eventName, ts]);
  updateUserEvents(qrId, eventName);
  return { success: true, message: 'Entry recorded', data: { qrId, name, eventName, timestamp: ts } };
}

function updateUserEvents(qrId, eventName) {
  const s = sheet('UserAttendance');
  const data = s.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === qrId) {
      const events = data[i][2] ? data[i][2].split(',').map(e => e.trim()) : [];
      if (events.indexOf(eventName) === -1) {
        events.push(eventName);
        s.getRange(i + 1, 3).setValue(events.join(','));
      }
      return { success: true, events };
    }
  }
  return { success: false, error: 'User not found' };
}

function getUser(qrId) {
  const s = sheet('UserAttendance');
  const data = s.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === qrId) {
      const events = data[i][2] ? data[i][2].split(',').map(e => e.trim()).filter(Boolean) : [];
      return { success: true, user: { qrId: data[i][0], name: data[i][1], events, registeredAt: data[i][3] } };
    }
  }
  return { success: false, error: 'User not found' };
}

function getEvents(qrId) {
  const s = sheet('EventEntries');
  const data = s.getDataRange().getValues();
  const events = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === qrId) {
      events.push({ qrId: data[i][0], name: data[i][1], eventName: data[i][2], timestamp: data[i][3] });
    }
  }
  return { success: true, events, count: events.length };
}
```

---

## Tech Stack

- **Angular 17** (AppModule, NOT standalone)
- **Angular Material** + **Angular CDK** with a dark theme
- **Angular Router** with lazy-loaded feature modules
- **Angular Animations** for page transitions and staggered list animations
- **`@zxing/ngx-scanner`** for QR scanning (camera access on the device)
- **SCSS** for all styling
- **Reactive Forms** with validators
- **Mobile-first responsive design** (target widths 375–430 px)

---

## Project Structure

```
src/
├── app/
│   ├── app.module.ts
│   ├── app-routing.module.ts
│   ├── app.component.ts / .html / .scss   (Bottom nav + route animations)
│   ├── core/
│   │   ├── services/sheets.service.ts     (All HTTP calls)
│   │   └── models/
│   │       ├── user.model.ts
│   │       └── event.model.ts
│   ├── shared/
│   │   ├── shared.module.ts
│   │   └── components/qr-scanner/         (Reusable scanner overlay)
│   └── features/
│       ├── registration/                  (Page 1)
│       ├── events/                        (Page 2 — sidenav shell + event-entry)
│       └── profile/                       (Page 3)
├── environments/
│   ├── environment.ts
│   └── environment.prod.ts
└── styles.scss
```

---

## Notes

- **CORS workaround**: Google Apps Script can be flaky with preflight requests. All HTTP calls use `responseType: 'text'` and parse JSON manually.
- **Camera permissions**: If the user denies camera access, the scanner shows a friendly "Camera Permission Denied" message instead of crashing.
- **Bottom nav** is fixed and always visible; it respects iOS safe-area insets.
- **All forms** use `ReactiveFormsModule` with `Validators.required`.
- **All API calls** disable their submit button and show a spinner while loading. Errors surface via `MatSnackBar`.
