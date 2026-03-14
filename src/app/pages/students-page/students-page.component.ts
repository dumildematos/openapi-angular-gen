import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import {
  ApiConfiguration,
  StudentsGetJSON,
  type StudentProgress,
} from '../../api';
import { StudentsService } from '../../services/students.service';

type StudentCard = {
  trackId: string;
  id: number | null;
  name: string;
  email: string;
  active: boolean;
  statusLabel: string;
  initials: string;
};

type StudentsState = {
  students: Array<StudentCard>;
  isLoading: boolean;
  error: string | null;
};

type ProgressSummary = {
  totalLessons: number;
  pendingLessons: number;
  completedLessons: number;
  canceledLessons: number;
  completionRate: number;
};

type ProgressState = {
  progress: ProgressSummary | null;
  isLoading: boolean;
  error: string | null;
};

@Component({
  selector: 'app-students-page',
  standalone: true,
  templateUrl: './students-page.component.html',
  styleUrl: './students-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentsPageComponent {
  private readonly studentsService = inject(StudentsService);
  private readonly apiConfiguration = inject(ApiConfiguration);
  private readonly reloadVersion = signal(0);

  readonly selectedStudentId = signal<number | null>(null);
  readonly rootUrl = this.apiConfiguration.rootUrl;
  readonly listPath = StudentsGetJSON.PATH;

  readonly studentsState = toSignal(
    toObservable(this.reloadVersion).pipe(
      switchMap(() =>
        this.studentsService.list().pipe(
          map((payload) => this.toReadyStudentsState(payload)),
          startWith(this.loadingStudentsState()),
          catchError((error) => of(this.errorStudentsState(error))),
        ),
      ),
    ),
    { initialValue: this.loadingStudentsState() },
  );

  readonly selectedStudent = computed<StudentCard | null>(() => {
    const selectedId = this.selectedStudentId();

    return (
      this.studentsState().students.find(
        (student) => student.id === selectedId,
      ) ?? null
    );
  });

  readonly progressState = toSignal(
    toObservable(this.selectedStudentId).pipe(
      switchMap((studentId) => {
        if (studentId === null) {
          return of(this.idleProgressState());
        }

        return this.studentsService.getProgress(studentId).pipe(
          map((progress) => this.toReadyProgressState(progress)),
          startWith(this.loadingProgressState()),
          catchError((error) => of(this.errorProgressState(error))),
        );
      }),
    ),
    { initialValue: this.idleProgressState() },
  );

  readonly totalStudents = computed(() => this.studentsState().students.length);
  readonly activeStudents = computed(
    () =>
      this.studentsState().students.filter((student) => student.active).length,
  );
  readonly selectableStudents = computed(
    () =>
      this.studentsState().students.filter((student) => student.id !== null)
        .length,
  );

  private readonly syncSelection = effect(
    () => {
      const state = this.studentsState();
      const currentId = this.selectedStudentId();
      const selectableStudents = state.students.filter(
        (student): student is StudentCard & { id: number } =>
          student.id !== null,
      );

      if (state.isLoading) {
        return;
      }

      if (selectableStudents.length === 0) {
        if (currentId !== null) {
          this.selectedStudentId.set(null);
        }
        return;
      }

      if (
        currentId === null ||
        !selectableStudents.some((student) => student.id === currentId)
      ) {
        this.selectedStudentId.set(selectableStudents[0].id);
      }
    },
    { allowSignalWrites: true },
  );

  reloadStudents(): void {
    this.reloadVersion.update((value) => value + 1);
  }

  selectStudent(student: StudentCard): void {
    if (student.id === null) {
      return;
    }

    this.selectedStudentId.set(student.id);
  }

  private loadingStudentsState(): StudentsState {
    return {
      students: [],
      isLoading: true,
      error: null,
    };
  }

  private errorStudentsState(error: unknown): StudentsState {
    return {
      students: [],
      isLoading: false,
      error: this.toErrorMessage(error),
    };
  }

  private toReadyStudentsState(payload: unknown): StudentsState {
    return {
      students: this.toStudentCards(payload),
      isLoading: false,
      error: null,
    };
  }

  private idleProgressState(): ProgressState {
    return {
      progress: null,
      isLoading: false,
      error: null,
    };
  }

  private loadingProgressState(): ProgressState {
    return {
      progress: null,
      isLoading: true,
      error: null,
    };
  }

  private errorProgressState(error: unknown): ProgressState {
    return {
      progress: null,
      isLoading: false,
      error: this.toErrorMessage(error),
    };
  }

  private toReadyProgressState(progress: StudentProgress): ProgressState {
    return {
      progress: this.toProgressSummary(progress),
      isLoading: false,
      error: null,
    };
  }

  private toStudentCards(payload: unknown): Array<StudentCard> {
    if (!Array.isArray(payload)) {
      return [];
    }

    return payload.map((entry, index) => this.toStudentCard(entry, index));
  }

  private toStudentCard(entry: unknown, index: number): StudentCard {
    const record = this.asRecord(entry);
    const id = typeof record['id'] === 'number' ? record['id'] : null;
    const name = this.asText(record['name']) ?? `Student ${index + 1}`;
    const email = this.asText(record['email']) ?? 'Email unavailable';
    const active = Boolean(record['active']);
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');

    return {
      trackId: id === null ? `student-${index}` : `student-${id}`,
      id,
      name,
      email,
      active,
      statusLabel: active ? 'Active' : 'Inactive',
      initials: initials || 'S',
    };
  }

  private toProgressSummary(progress: StudentProgress): ProgressSummary {
    const totalLessons = progress.totalLessons ?? 0;
    const completedLessons = progress.completedLessons ?? 0;

    return {
      totalLessons,
      pendingLessons: progress.pendingLessons ?? 0,
      completedLessons,
      canceledLessons: progress.canceledLessons ?? 0,
      completionRate:
        totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0,
    };
  }

  private asRecord(value: unknown): Record<string, unknown> {
    if (value && typeof value === 'object') {
      return value as Record<string, unknown>;
    }

    return {};
  }

  private asText(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Unable to load student data from the API.';
  }
}
