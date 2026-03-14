import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { WeatherForecastService } from './weather-forecast.service';

describe('WeatherForecastService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
  });

  it('should be created', () => {
    const service = TestBed.inject(WeatherForecastService);
    expect(service).toBeTruthy();
  });
});
