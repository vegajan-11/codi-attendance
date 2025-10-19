import { TestBed } from '@angular/core/testing';

import { RfidLookUpService } from './rfid-look-up-service';

describe('RfidLookUpService', () => {
  let service: RfidLookUpService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RfidLookUpService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
