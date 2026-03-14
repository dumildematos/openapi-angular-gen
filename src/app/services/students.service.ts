import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import {
  type StrictHttpResponse,
  type Student,
  type StudentProgress,
  StudentsGetJSON,
  StudentsIdDeleteJSON,
  StudentsIdGetJSON,
  StudentsIdProgressGetJSON,
  StudentsIdPutJSON,
  StudentsPostJSON,
  type StudentsGet$Params,
} from '../api';

@Injectable({ providedIn: 'root' })
export class StudentsService {
  private readonly studentsGetRequest = inject(StudentsGetJSON);
  private readonly studentsPostRequest = inject(StudentsPostJSON);
  private readonly studentsIdGetRequest = inject(StudentsIdGetJSON);
  private readonly studentsIdPutRequest = inject(StudentsIdPutJSON);
  private readonly studentsIdDeleteRequest = inject(StudentsIdDeleteJSON);
  private readonly studentsIdProgressGetRequest = inject(
    StudentsIdProgressGetJSON,
  );

  list$Response(
    params?: StudentsGet$Params,
  ): Observable<StrictHttpResponse<unknown>> {
    return this.studentsGetRequest.execute$Response(params);
  }

  list(params?: StudentsGet$Params): Observable<unknown> {
    return this.list$Response(params).pipe(map((response) => response.body));
  }

  create$Response(student: Student): Observable<StrictHttpResponse<unknown>> {
    return this.studentsPostRequest.execute$Response({ body: student });
  }

  create(student: Student): Observable<unknown> {
    return this.create$Response(student).pipe(map((response) => response.body));
  }

  getById$Response(id: number): Observable<StrictHttpResponse<Student>> {
    return this.studentsIdGetRequest.execute$Response({ id });
  }

  getById(id: number): Observable<Student> {
    return this.getById$Response(id).pipe(map((response) => response.body));
  }

  update$Response(
    id: number,
    student: Student,
  ): Observable<StrictHttpResponse<Student>> {
    return this.studentsIdPutRequest.execute$Response({ id, body: student });
  }

  update(id: number, student: Student): Observable<Student> {
    return this.update$Response(id, student).pipe(
      map((response) => response.body),
    );
  }

  delete$Response(id: number): Observable<StrictHttpResponse<unknown>> {
    return this.studentsIdDeleteRequest.execute$Response({ id });
  }

  delete(id: number): Observable<unknown> {
    return this.delete$Response(id).pipe(map((response) => response.body));
  }

  getProgress$Response(
    id: number,
  ): Observable<StrictHttpResponse<StudentProgress>> {
    return this.studentsIdProgressGetRequest.execute$Response({ id });
  }

  getProgress(id: number): Observable<StudentProgress> {
    return this.getProgress$Response(id).pipe(map((response) => response.body));
  }
}
