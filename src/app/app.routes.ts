import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'students',
  },
  {
    path: 'students',
    loadComponent: () =>
      import('./pages/students-page/students-page.component').then(
        (module) => module.StudentsPageComponent,
      ),
  },
  {
    path: '**',
    redirectTo: 'students',
  },
];
