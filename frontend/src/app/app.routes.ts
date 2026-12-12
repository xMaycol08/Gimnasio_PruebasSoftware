import { Routes } from '@angular/router';
import { authGuard, invitadoGuard } from './core/auth/auth.guard';
import { Shell } from './layout/shell/shell';

const TITULO = 'Gimnasio';

// Las pantallas se cargan bajo demanda. Pagos, accesos y reportes llegan en la fase 4.
export const routes: Routes = [
  {
    path: 'login',
    title: `Iniciar sesión · ${TITULO}`,
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'clientes' },
      {
        path: 'clientes',
        title: `Clientes · ${TITULO}`,
        loadComponent: () => import('./features/clientes/clientes-lista/clientes-lista').then((m) => m.ClientesLista),
      },
      {
        path: 'clientes/nuevo',
        title: `Nuevo cliente · ${TITULO}`,
        loadComponent: () => import('./features/clientes/cliente-form/cliente-form').then((m) => m.ClienteForm),
      },
      {
        path: 'clientes/:id/editar',
        title: `Editar cliente · ${TITULO}`,
        loadComponent: () => import('./features/clientes/cliente-form/cliente-form').then((m) => m.ClienteForm),
      },
      {
        path: 'membresias',
        title: `Membresías · ${TITULO}`,
        loadComponent: () =>
          import('./features/membresias/membresias-lista/membresias-lista').then((m) => m.MembresiasLista),
      },
      {
        path: 'membresias/nueva',
        title: `Nueva membresía · ${TITULO}`,
        loadComponent: () =>
          import('./features/membresias/membresia-form/membresia-form').then((m) => m.MembresiaForm),
      },
      {
        path: 'membresias/:id/editar',
        title: `Editar membresía · ${TITULO}`,
        loadComponent: () =>
          import('./features/membresias/membresia-form/membresia-form').then((m) => m.MembresiaForm),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
