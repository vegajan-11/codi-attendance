import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { DatabaseService } from '../database-service';
import { EventModel } from '../../models/event.model';

@Injectable({ providedIn: 'root' })
export class EventService {
  private dbName = 'events';
  private events$ = new BehaviorSubject<EventModel[]>([]);

  constructor(private dbService: DatabaseService) {
    // subscribe to DB changes via DatabaseService
    this.dbService.getDocs$(this.dbName).subscribe((docs: any[]) => {
      const events = docs.map(doc => new EventModel(doc));
      this.events$.next(events);
    });
  }

  /** Observable of all events */
  getEvents$() {
    return this.events$.asObservable();
  }

  /** Observable of active events for today */
  getActiveEvents$() {
    const todayStr = new Date().toISOString().split('T')[0];

    return this.events$.pipe(
      map(events => events.filter(e => e.date === todayStr))
    );
  }

  /** Add a new event */
  async addEvent(event: EventModel) {
    const db = this.dbService.getDb(this.dbName);
    const doc: any = { ...event };
    if (doc.date) doc.date = new Date(doc.date).toISOString().split('T')[0];
    delete doc._id;
    delete doc._rev;
    await db.post(doc);
  }

  /** Update an event */
  async updateEvent(event: EventModel) {
    if (!event._id || !event._rev) throw new Error('Event must have _id and _rev to update');
    const db = this.dbService.getDb(this.dbName);
    const updated: any = { ...event };
    if (updated.date) updated.date = new Date(updated.date).toISOString().split('T')[0];
    const res = await db.put(updated);
    updated._rev = res.rev;
  }
}
