
export interface MemberModel {
  _id?: string;
  _rev?: string;
  firstName: string;
  lastName: string;
  rfid?: string;
  [key: string]: any;
}