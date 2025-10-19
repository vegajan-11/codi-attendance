import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DatabaseService } from '../database-service';
import { RfidModel } from '../../models/rfid.model';

@Injectable({ providedIn: 'root' })
export class RfidLookUpService {
  private rfids$ = new BehaviorSubject<RfidModel[]>([]);

  constructor(private dbService: DatabaseService) {
    // Subscribe to centralized changes for the 'rfids' DB
    this.dbService.getDocs$('rfids').subscribe(docs => {
      this.rfids$.next(docs);
    });
  }

  /** Expose RFID list as observable */
  getRfids() {
    return this.rfids$.asObservable();
  }

  /** Get memberId for a specific RFID code */
  async getMemberIdByRfid(code: string): Promise<string | null> {
    const db = this.dbService.getDb('rfids');
    const id = `rfid:${code.trim()}`;
    try {
      const doc: any = await db.get(id);
      return doc.memberId || null;
    } catch (err: any) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  /** Assign a new RFID to a member */
  async assignRfid(memberId: string, code: string): Promise<{ success: boolean; message: string }> {
    const db = this.dbService.getDb('rfids');
    const id = `rfid:${code.trim()}`;

    // Check if RFID exists
    try {
      const existing: any = await db.get(id);
      if (existing.memberId !== memberId) {
        return { success: false, message: `RFID already assigned to another member.` };
      }
      return { success: false, message: `RFID already assigned to this member.` };
    } catch (err: any) {
      if (err.status !== 404) throw err;
    }

    const rfid: RfidModel = {
      id,
      memberId,
      code: code.trim(),
      assignedAt: new Date().toISOString(),
    };

    await db.put({ _id: id, ...rfid });

    return { success: true, message: `RFID ${code} assigned successfully.` };
  }

  /** Get all RFIDs for a member */
  async getRfidsByMember(memberId: string): Promise<RfidModel[]> {
    const db = this.dbService.getDb('rfids');
    const result = await db.find({ selector: { memberId } });
    return result.docs as RfidModel[];
  }

  /** Remove an RFID */
  async removeRfid(code: string): Promise<void> {
    const db = this.dbService.getDb('rfids');
    const id = `rfid:${code.trim()}`;
    const doc = await db.get(id);
    await db.remove(doc);
  }
}
