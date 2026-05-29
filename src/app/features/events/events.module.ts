import { NgModule } from '@angular/core';

import { SharedModule } from '../../shared/shared.module';
import { EventsRoutingModule } from './events-routing.module';
import { EventsComponent } from './events.component';
import { EventEntryComponent } from './event-entry/event-entry.component';

@NgModule({
  declarations: [EventsComponent, EventEntryComponent],
  imports: [SharedModule, EventsRoutingModule]
})
export class EventsModule {}
