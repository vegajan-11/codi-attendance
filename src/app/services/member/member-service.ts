import { Injectable } from '@angular/core';
import PouchDB from 'pouchdb';
import PouchFind from 'pouchdb-find';
import { environment } from '../../../environments/environment';
import { MemberModel } from '../../models/member.model';

PouchDB.plugin(PouchFind);


@Injectable({
  providedIn: 'root',
})
export class MemberService {
  private localDb: PouchDB.Database<any>;
  private remoteDb: PouchDB.Database<any>;
  private remoteUrl = `${environment.protocol}://${environment.username}:${environment.password}@${environment.host}:${environment.port}/members`;

  constructor() {
    this.localDb = new PouchDB('members');
    this.remoteDb = new PouchDB(this.remoteUrl);

    // Ensure indexes
    this.createIndexes();

    // Start live sync
    this.syncMembers();
  }

  private async createIndexes() {
    try {
      await this.localDb.createIndex({ index: { fields: ['firstName'] } });
      await this.localDb.createIndex({ index: { fields: ['lastName'] } });
      await this.localDb.createIndex({ index: { fields: ['rfid'] } });
    } catch (err) {
      console.error('Error creating indexes:', err);
    }
  }

  private syncMembers() {
    this.localDb.sync(this.remoteDb, {
      live: true,
      retry: true,
      heartbeat: 10000,
    })
      .on('paused', err => console.log('Members sync paused', err))
      .on('active', () => console.log('Members sync resumed'))
      .on('error', err => console.error('Members sync error', err));
  }

  /** Get member by RFID code */
  async getMemberByRfid(rfid: string): Promise<MemberModel | null> {
    const result = await this.localDb.find({ selector: { rfid } });
    return result.docs[0] || null;
  }

  /** Get member by ID */
  async getMemberById(id: string): Promise<MemberModel | null> {
    try {
      const doc = await this.localDb.get(id);
      return doc;
    } catch (err: any) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  /** Search members by name (first or last) */
  async searchMembersByName(query: string): Promise<MemberModel[]> {
    if (!query) return [];

    const result = await this.localDb.find({
      selector: {
        $or: [
          { firstName: { $regex: new RegExp(query, 'i') } },
          { lastName: { $regex: new RegExp(query, 'i') } },
        ],
      },
      limit: 10,
    });

    return result.docs;
  }

  /** Add or update member */
  async upsertMember(member: MemberModel): Promise<MemberModel> {
    const doc: any = { ...member };
    delete doc._rev; // if updating, _rev will be provided

    if (member._id) {
      const existing = await this.localDb.get(member._id).catch(() => null);
      if (existing) {
        doc._rev = existing._rev;
        await this.localDb.put(doc);
        return { ...doc, _rev: doc._rev };
      }
    }

    const response = await this.localDb.post(doc);
    return { ...doc, _id: response.id, _rev: response.rev };
  }

  /** Delete member */
  async deleteMember(member: MemberModel) {
    if (!member._id || !member._rev) throw new Error('Member must have _id and _rev');
    await this.localDb.remove(member._id, member._rev);
  }
}
