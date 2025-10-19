import { Component, ViewChild } from '@angular/core';
import { DatePipe, CommonModule } from '@angular/common';
import { IonicModule, ToastController, IonInput } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { add, personCircleOutline } from 'ionicons/icons';

import { MemberService } from '../services/member/member-service';
import { EventService } from '../services/event/event-service';
import { AttendanceService } from '../services/attendance/attendance-service';
import { RfidLookUpService } from '../services/rfid/rfid-look-up-service';

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [DatePipe, IonicModule, CommonModule, FormsModule],
})
export class HomePage {
  @ViewChild('searchInput', { static: false }) searchInput!: IonInput;

  // form state
  searchText = '';
  inputType: 'text' | 'password' = 'text';
  searchResults: any[] = [];

  // events
  events: any[] = [];
  currentEvent: any;
  showEventModal = false;

  // attendance logs filtered by current event
  attendanceLogs$: Observable<any[]> = new Observable();

  // welcome modal/message
  welcomeMessage = false;
  currentMember: any;

  constructor(
    private memberService: MemberService,
    private eventService: EventService,
    private attendanceService: AttendanceService,
    private toastCtrl: ToastController,
    private rfidLookup: RfidLookUpService
  ) {
    addIcons({ personCircleOutline, add });
  }

 async ngOnInit() {
  this.eventService.getActiveEvents$().subscribe(events => {
    this.events = events;

    if (events.length === 1) {
      this.currentEvent = events[0];
      this.selectEvent(this.currentEvent);
    } else if (events.length > 1) {
      this.showEventModal = true;
    } else {
      this.currentEvent = null;
    }
  });
}

  async selectEvent(event: any) {
    this.currentEvent = event;
    this.currentMember = null; // clear previous member
    await this.attendanceService.setCurrentEvent(event._id);
    this.showEventModal = false;

    // Attendance logs only for this event
    this.attendanceLogs$ = this.attendanceService.logs$.pipe(
      map(logs => logs.filter(log => log.eventId === event._id))
    );
  }

  async onType(event: any) {
    const value = event.target.value?.trim() || '';
    this.searchText = value;
    this.inputType = /^\d+$/.test(value) ? 'password' : 'text';

    if (!value) {
      this.searchResults = [];
      return;
    }

    if (this.inputType === 'text') {
      this.searchResults = await this.memberService.searchMembersByName(value);
    }
  }

  async onEnter() {
    const value = this.searchText.trim();
    if (!value) return;

    if (/^\d+$/.test(value)) {
      const memberId = await this.rfidLookup.getMemberIdByRfid(value);
      if (memberId) {
        const member = await this.memberService.getMemberById(memberId);
        member ? this.selectMember(member) : this.showToast(`Member not found for RFID ${value}`);
      } else {
        this.showToast(`RFID not found`);
      }
    } else {
      if (this.searchResults.length === 1) {
        this.selectMember(this.searchResults[0]);
      } else if (this.searchResults.length > 1) {
        this.showToast(`Multiple members found. Please select from the list.`, 'warning');
      } else {
        this.showToast(`No member found. Please check the name.`, 'danger');
      }
    }
    this.resetInput();
  }

  async selectMember(member: any) {
    this.searchResults = [];
    this.searchText = '';

    if (!this.currentEvent) {
      this.showToast('Please select an event first', 'warning');
      return;
    }

    const status = await this.attendanceService.logAttendance(
      member._id,
      this.currentEvent._id,
      member
    );

    if (status === 'duplicate') {
      this.showToast(`${member.firstName} ${member.lastName} has already logged in.`, 'warning');
      return;
    }

    if (status === 'success') {
      const logEntry = {
        name: `${member.firstName} ${member.lastName}`,
        photoUrl: member.photoUrl,
        timeIn: new Date(),
      };
      this.currentMember = logEntry;
      this.welcomeMessage = true;

      setTimeout(() => {
        this.welcomeMessage = false;
      }, 3000);
    }
  }

  private resetInput() {
    this.searchText = '';
    this.searchResults = [];
    setTimeout(async () => {
      if (this.searchInput && typeof this.searchInput.setFocus === 'function') {
        await this.searchInput.setFocus();
      }
    }, 50);
  }

  private async showToast(message: string, color: string = 'danger') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'middle',
      color,
    });
    await toast.present();
  }

  setFullScreen() {
    setTimeout(() => this.searchInput.setFocus(), 100);
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen();
    } else if ((el as any).webkitRequestFullscreen) {
      (el as any).webkitRequestFullscreen();
    }
  }
}
