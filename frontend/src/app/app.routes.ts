import { Routes } from '@angular/router';
import { authGuard, invitadoGuard } from './core/auth/auth.guard';
import { Shell } from './layout/shell/shell';

const TITULO = 'Gimnasio';

// Las pantallas se cargan bajo demanda. Pagos, accesos y reportes se agregaron en la fase 4.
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
      {
        path: 'pagos',
        title: `Pagos · ${TITULO}`,
        loadComponent: () => import('./features/pagos/pagos-lista/pagos-lista').then((m) => m.PagosLista),
      },
      {
        // ?cliente=&membresia= llegan como input() para «Renovar».
        path: 'pagos/nuevo',
        title: `Registrar pago · ${TITULO}`,
        loadComponent: () => import('./features/pagos/pago-form/pago-form').then((m) => m.PagoForm),
      },
      {
        path: 'accesos',
        title: `Accesos · ${TITULO}`,
        loadComponent: () =>
          import('./features/accesos/control-acceso/control-acceso').then((m) => m.ControlAcceso),
      },
      {
        path: 'reportes',
        loadComponent: () => import('./features/reportes/reportes').then((m) => m.Reportes),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'vencimientos' },
          {
            path: 'vencimientos',
            title: `Reporte de vencimientos · ${TITULO}`,
            loadComponent: () =>
              import('./features/reportes/reporte-vencimientos/reporte-vencimientos').then(
                (m) => m.ReporteVencimientos,
              ),
          },
          {
            path: 'asistencia',
            title: `Reporte de asistencia · ${TITULO}`,
            loadComponent: () =>
              import('./features/reportes/reporte-asistencia/reporte-asistencia').then((m) => m.ReporteAsistencia),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
