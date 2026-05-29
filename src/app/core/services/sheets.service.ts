import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';
import { EventEntry } from '../models/event.model';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface GetUserResponse {
  success: boolean;
  user?: User;
  error?: string;
}

export interface GetEventsResponse {
  success: boolean;
  events: EventEntry[];
  count: number;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class SheetsService {
  private url = environment.webAppUrl;

  constructor(private http: HttpClient) {}

  private post<T>(body: object): Observable<T> {
    return this.http
      .post(this.url, JSON.stringify(body), { responseType: 'text' })
      .pipe(
        map((res) => JSON.parse(res) as T),
        catchError((err) => throwError(() => this.normalizeError(err)))
      );
  }

  private get<T>(params: { [key: string]: string }): Observable<T> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([k, v]) => {
      httpParams = httpParams.set(k, v);
    });
    return this.http
      .get(this.url, { params: httpParams, responseType: 'text' })
      .pipe(
        map((res) => JSON.parse(res) as T),
        catchError((err) => throwError(() => this.normalizeError(err)))
      );
  }

  private normalizeError(err: unknown): Error {
    if (err instanceof Error) {
      return err;
    }
    try {
      return new Error(typeof err === 'string' ? err : JSON.stringify(err));
    } catch {
      return new Error('Network or server error');
    }
  }

  registerUser(qrId: string, name: string): Observable<ApiResponse<User>> {
    return this.post<ApiResponse<User>>({
      action: 'registerUser',
      qrId,
      name
    });
  }

  addEventEntry(
    qrId: string,
    name: string,
    eventName: string
  ): Observable<ApiResponse<EventEntry>> {
    return this.post<ApiResponse<EventEntry>>({
      action: 'addEventEntry',
      qrId,
      name,
      eventName
    });
  }

  updateUserEvents(
    qrId: string,
    eventName: string
  ): Observable<ApiResponse<{ events: string[] }> & { events?: string[] }> {
    return this.post<
      ApiResponse<{ events: string[] }> & { events?: string[] }
    >({
      action: 'updateUserEvents',
      qrId,
      eventName
    });
  }

  getUserByQrId(qrId: string): Observable<GetUserResponse> {
    return this.get<GetUserResponse>({ action: 'getUser', qrId });
  }

  getEventsByQrId(qrId: string): Observable<GetEventsResponse> {
    return this.get<GetEventsResponse>({ action: 'getEvents', qrId });
  }

  ping(): Observable<{ status: string; message: string }> {
    return this.get<{ status: string; message: string }>({ action: 'ping' });
  }
}
