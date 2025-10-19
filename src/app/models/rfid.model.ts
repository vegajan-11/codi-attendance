export interface RfidModel {
  id: string;         // internal ID like "rfid:12345"
  memberId: string;   // ID of the member assigned
  code: string;       // the RFID code itself
  assignedAt: string; // ISO string of assignment date
}