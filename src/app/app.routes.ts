import { resource } from '@angular/core';
import type { Routes } from '@angular/router';
import { ROUTE_PATHS } from './core/constants/routes.const';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: ROUTE_PATHS.SUMMARIZER,
  },
  {
    path: ROUTE_PATHS.COUNTRY,
    loadComponent: () => import('./features/country/country.component'),
    resources: (ctx) => ({
      countries: resource({
        loader: () => import('@/public/countries.json').then((module) => module.default.countries),
      }),
    }),
  },
  {
    path: ROUTE_PATHS.SUMMARIZER,
    loadComponent: () => import('./features/summarizer/summarizer.component'),
  },
  {
    path: '**',
    redirectTo: ROUTE_PATHS.COUNTRY,
  },
];
