import { Routes } from '@angular/router';

export const TRAVEL_POLICY_ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Travel Policies — TMS Portal',
    loadComponent: () => import('./travel-policies-page').then((m) => m.TravelPoliciesPage),
  },
  {
    path: 'new',
    title: 'Create Travel Policy — TMS Portal',
    loadComponent: () =>
      import('./travel-policy-form-page').then((m) => m.TravelPolicyFormPage),
  },
  {
    path: ':id/edit',
    title: 'Edit Travel Policy — TMS Portal',
    loadComponent: () =>
      import('./travel-policy-form-page').then((m) => m.TravelPolicyFormPage),
  },
];
