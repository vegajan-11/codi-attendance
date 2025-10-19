// attendance-log.model.ts
export interface AttendanceLog {
  _id: string;               // CouchDB document ID (ISO timestamp used for uniqueness)
  _rev?: string;             // CouchDB revision, optional
  memberId: string;          // ID of the member attending
  eventId: string;           // ID of the event
  name: string;              // Member's first name
  photoUrl?: string;         // Optional photo URL
  timeIn: string;            // ISO string for check-in time
  notes?: string;            // Optional notes (for future use)
}