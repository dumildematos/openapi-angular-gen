import { computed, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith } from 'rxjs';

import { ApiConfiguration } from './api/api-configuration';
import type { WeatherForecast } from './api/models/weather-forecast';
import { WeatherForecastService } from './services/weather-forecast.service';

type ForecastCard = {
  dateLabel: string;
  dayLabel: string;
  summary: string;
  temperatureC: number;
  temperatureF: number;
  temperatureBand: 'cold' | 'mild' | 'warm';
};

type WeatherViewState = {
  forecasts: Array<ForecastCard>;
  isLoading: boolean;
  error: string | null;
  updatedAt: string | null;
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

const DAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly apiConfiguration = inject(ApiConfiguration);
  private readonly weatherForecastService = inject(WeatherForecastService);

  readonly title = 'Weather Forecast';
  readonly subtitle =
    'Generated Angular client calling the ASP.NET WeatherForecast endpoint.';
  readonly rootUrl = this.apiConfiguration.rootUrl;
  readonly endpointPath = '/WeatherForecast';

  readonly weatherState = toSignal(
    this.weatherForecastService.getForecast().pipe(
      map((forecasts) => this.toReadyState(forecasts)),
      startWith(this.loadingState()),
      catchError((error) => of(this.errorState(error))),
    ),
    { initialValue: this.loadingState() },
  );

  readonly heroForecast = computed<ForecastCard | null>(
    () => this.weatherState().forecasts[0] ?? null,
  );

  readonly forecastCount = computed(() => this.weatherState().forecasts.length);

  readonly averageTemperature = computed<number | null>(() => {
    const forecasts = this.weatherState().forecasts;

    if (forecasts.length === 0) {
      return null;
    }

    const total = forecasts.reduce(
      (sum, forecast) => sum + forecast.temperatureC,
      0,
    );

    return Math.round(total / forecasts.length);
  });

  readonly warmestForecast = computed<ForecastCard | null>(() => {
    const forecasts = this.weatherState().forecasts;

    if (forecasts.length === 0) {
      return null;
    }

    return forecasts.reduce((warmest, current) => {
      return current.temperatureC > warmest.temperatureC ? current : warmest;
    });
  });

  private loadingState(): WeatherViewState {
    return {
      forecasts: [],
      isLoading: true,
      error: null,
      updatedAt: null,
    };
  }

  private errorState(error: unknown): WeatherViewState {
    return {
      forecasts: [],
      isLoading: false,
      error: this.toErrorMessage(error),
      updatedAt: null,
    };
  }

  private toReadyState(forecasts: Array<WeatherForecast>): WeatherViewState {
    return {
      forecasts: forecasts.map((forecast) => this.toForecastCard(forecast)),
      isLoading: false,
      error: null,
      updatedAt: TIME_FORMATTER.format(new Date()),
    };
  }

  private toForecastCard(forecast: WeatherForecast): ForecastCard {
    const date = forecast.date ? new Date(forecast.date) : null;
    const temperatureC = forecast.temperatureC ?? 0;
    const temperatureF =
      forecast.temperatureF ?? Math.round((temperatureC * 9) / 5 + 32);

    return {
      dateLabel:
        date && !Number.isNaN(date.valueOf())
          ? DATE_FORMATTER.format(date)
          : 'Date unavailable',
      dayLabel:
        date && !Number.isNaN(date.valueOf())
          ? DAY_FORMATTER.format(date)
          : 'Unknown day',
      summary: forecast.summary?.trim() || 'Clear conditions',
      temperatureC,
      temperatureF,
      temperatureBand:
        temperatureC >= 24 ? 'warm' : temperatureC <= 8 ? 'cold' : 'mild',
    };
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Unable to load the weather forecast. Verify the API is running and reachable.';
  }
}
