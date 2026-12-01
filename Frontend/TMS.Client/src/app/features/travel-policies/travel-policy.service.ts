import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  TravelPolicyDto,
  TravelPolicyUpsertPayload,
  UpdateTravelPolicyStatusPayload,
} from './travel-policies.models';

@Injectable({ providedIn: 'root' })
export class TravelPolicyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin/travel-policies`;

  getAll(): Observable<TravelPolicyDto[]> {
    return this.http.get<TravelPolicyDto[]>(this.baseUrl);
  }

  getById(id: number): Observable<TravelPolicyDto> {
    return this.http.get<TravelPolicyDto>(`${this.baseUrl}/${id}`);
  }

  create(payload: TravelPolicyUpsertPayload): Observable<TravelPolicyDto> {
    return this.http.post<TravelPolicyDto>(this.baseUrl, payload);
  }

  update(id: number, payload: TravelPolicyUpsertPayload): Observable<TravelPolicyDto> {
    return this.http.put<TravelPolicyDto>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, isActive: boolean): Observable<TravelPolicyDto> {
    const body: UpdateTravelPolicyStatusPayload = { isActive };
    return this.http.patch<TravelPolicyDto>(`${this.baseUrl}/${id}/status`, body);
  }
}
