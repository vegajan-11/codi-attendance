import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DatabaseService } from '../database-service';
import { AttendanceLog } from '../../models/attendance-log.model';

@Injectable({
  providedIn: 'root',
})
export class AttendanceService {
  private logsSubject = new BehaviorSubject<AttendanceLog[]>([]);
  logs$ = this.logsSubject.asObservable();

  private currentEventId: string | null = null;

  constructor(private dbService: DatabaseService) {
    // Subscribe to DB changes via DatabaseService
    this.dbService.getDocs$('attendance').subscribe((docs: any[]) => {
      this.refreshLogs(docs);
    });
  }

  /** Set the current event for filtering */
  async setCurrentEvent(eventId: string) {
    this.currentEventId = eventId;
    const allLogs = await this.dbService.getDb('attendance').allDocs({ include_docs: true });
    const logs = allLogs.rows.map((r: { doc: any; }) => r.doc);
    this.refreshLogs(logs);
  }

  /** Log attendance */
  async logAttendance(memberId: string, eventId: string, member: any): Promise<'success' | 'duplicate' | 'error'> {
    try {
      const db = this.dbService.getDb('attendance');

      // Check for duplicate
      const existing = await db.find({ selector: { memberId, eventId }, limit: 1 });
      if (existing.docs.length > 0) return 'duplicate';

      const log: AttendanceLog = {
        _id: new Date().toISOString(),
        memberId,
        eventId,
        name: `${member.firstName} ${member.lastName[0]}.`,
        photoUrl: member.photoUrl,
        timeIn: new Date().toISOString(),
      };

      await db.put(log);
      return 'success';
    } catch (err) {
      console.error('logAttendance error:', err);
      return 'error';
    }
  }

  /** Fetch logs by event (non-reactive) */
  async getLogsByEvent(eventId: string): Promise<AttendanceLog[]> {
    const db = this.dbService.getDb('attendance');
    const result = await db.find({ selector: { eventId } });
    return result.docs.sort((a: any, b: any) => (a.timeIn < b.timeIn ? 1 : -1));
  }

  /** Refresh BehaviorSubject with optional filtering */
  private refreshLogs(docs: any[]) {
    let logs = docs || [];
    if (this.currentEventId) {
      logs = logs.filter(l => l.eventId === this.currentEventId);
    }
    logs = logs.sort((a, b) => (a.timeIn < b.timeIn ? 1 : -1));
    this.logsSubject.next(logs);
  }
}
