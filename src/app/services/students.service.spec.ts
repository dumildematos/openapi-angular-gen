import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { StudentsService } from './students.service';

describe('StudentsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
  });

  it('creates the service', () => {
    const service = TestBed.inject(StudentsService);

    expect(service).toBeTruthy();
  });
});
