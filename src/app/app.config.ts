import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { provideApiConfiguration } from './api/api-configuration';
import { routes } from './app.routes';

const API_ROOT_URL = 'http://127.0.0.1:8080';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideApiConfiguration(API_ROOT_URL),
    provideHttpClient(),
    provideRouter(routes),
  ],
};
