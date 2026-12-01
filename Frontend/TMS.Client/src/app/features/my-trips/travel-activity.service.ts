import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TravelActivityDto, TravelActivityUpsertPayload } from './travel-activity.models';

@Injectable({ providedIn: 'root' })
export class TravelActivityService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = environment.apiBaseUrl;

  getForTrip(travelRequestId: number): Observable<TravelActivityDto[]> {
    return this.http.get<TravelActivityDto[]>(
      `${this.apiBase}/trips/${travelRequestId}/activities`,
    );
  }

  getById(activityId: number): Observable<TravelActivityDto> {
    return this.http.get<TravelActivityDto>(`${this.apiBase}/activities/${activityId}`);
  }

  create(
    travelRequestId: number,
    payload: TravelActivityUpsertPayload,
  ): Observable<TravelActivityDto> {
    return this.http.post<TravelActivityDto>(
      `${this.apiBase}/trips/${travelRequestId}/activities`,
      payload,
    );
  }

  update(
    activityId: number,
    payload: TravelActivityUpsertPayload,
  ): Observable<TravelActivityDto> {
    return this.http.put<TravelActivityDto>(
      `${this.apiBase}/activities/${activityId}`,
      payload,
    );
  }

  delete(activityId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBase}/activities/${activityId}`);
  }
}
