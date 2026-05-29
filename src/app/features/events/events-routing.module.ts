import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { EventsComponent } from './events.component';
import { EventEntryComponent } from './event-entry/event-entry.component';

const routes: Routes = [
  {
    path: '',
    component: EventsComponent,
    children: [
      { path: '', redirectTo: 'pot-creation', pathMatch: 'full' },
      {
        path: 'pot-creation',
        component: EventEntryComponent,
        data: {
          eventId: 'Pot Creation',
          eventLabel: 'Pot Creation',
          icon: 'emoji_nature',
          color: '#E67E22',
          animation: 'pot'
        }
      },
      {
        path: 'music',
        component: EventEntryComponent,
        data: {
          eventId: 'Music',
          eventLabel: 'Music',
          icon: 'music_note',
          color: '#8E44AD',
          animation: 'music'
        }
      },
      {
        path: 'dance',
        component: EventEntryComponent,
        data: {
          eventId: 'Dance',
          eventLabel: 'Dance',
          icon: 'celebration',
          color: '#E91E63',
          animation: 'dance'
        }
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class EventsRoutingModule {}
