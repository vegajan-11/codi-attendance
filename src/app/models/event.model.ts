// src/app/models/event.model.ts
export class EventModel {
  _id?: string;    // CouchDB document ID
  _rev?: string;   // CouchDB revision
  title: string;
  date: string;    // stored as 'YYYY-MM-DD'
  location?: string;
  description?: string;

  constructor(data: Partial<EventModel> = {}) {
    this._id = data._id;
    this._rev = data._rev;
    this.title = data.title || '';
    this.date = data.date || new Date().toISOString().split('T')[0];
    this.location = data.location || '';
    this.description = data.description || '';
  }
}
