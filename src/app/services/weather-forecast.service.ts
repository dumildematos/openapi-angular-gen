import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { ApiConfiguration } from '../api/api-configuration';
import type { WeatherForecast } from '../api/models/weather-forecast';
import type { StrictHttpResponse } from '../api/strict-http-response';
import { getWeatherForecast$Json } from '../api/fn/weather-forecast/get-weather-forecast-json';
import type { GetWeatherForecast$Json$Params } from '../api/fn/weather-forecast/get-weather-forecast-json';
import { getWeatherForecast$Plain } from '../api/fn/weather-forecast/get-weather-forecast-plain';
import type { GetWeatherForecast$Plain$Params } from '../api/fn/weather-forecast/get-weather-forecast-plain';

@Injectable({ providedIn: 'root' })
export class WeatherForecastService {
  private readonly apiConfiguration = inject(ApiConfiguration);

  getForecast$Response(
    params?: GetWeatherForecast$Json$Params,
  ): Observable<StrictHttpResponse<Array<WeatherForecast>>> {
    return this.apiConfiguration.inject(getWeatherForecast$Json, params);
  }

  getForecast(
    params?: GetWeatherForecast$Json$Params,
  ): Observable<Array<WeatherForecast>> {
    return this.getForecast$Response(params).pipe(
      map((response) => response.body),
    );
  }

  getForecastPlain$Response(
    params?: GetWeatherForecast$Plain$Params,
  ): Observable<StrictHttpResponse<Array<WeatherForecast>>> {
    return this.apiConfiguration.inject(getWeatherForecast$Plain, params);
  }

  getForecastPlain(
    params?: GetWeatherForecast$Plain$Params,
  ): Observable<Array<WeatherForecast>> {
    return this.getForecastPlain$Response(params).pipe(
      map((response) => response.body),
    );
  }
}
