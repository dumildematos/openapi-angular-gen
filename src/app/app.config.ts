import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { provideApiConfiguration } from './api/api-configuration';
import { routes } from './app.routes';

const API_ROOT_URL = 'https://localhost:7295';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideApiConfiguration(API_ROOT_URL),
    provideHttpClient(),
    provideRouter(routes),
  ],
};
