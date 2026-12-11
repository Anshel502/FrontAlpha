import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from '../auth.guard';

import { NavbarUsuarioComponent } from './components/navbar-usuario/navbar-usuario.component';
import { PerfilUsuarioComponent } from './components/perfil-usuario/perfil-usuario.component';
import { PrestamosComponent } from './components/prestamos/prestamos.component';
import { ListaLibrosComponent } from './components/lista-libros/lista-libros.component';

const routes: Routes = [
  {
    path: '',
    component: NavbarUsuarioComponent,
    children: [
      {
        path: 'perfil',
        component: PerfilUsuarioComponent
      },
      {
        path: 'historial',
        component: PrestamosComponent,
        canActivate: [authGuard],
        data: { roles: [2] }
      },
      {
        path: 'notificaciones',
        component: ListaLibrosComponent,
        canActivate: [authGuard],
        data: { roles: [2] }
      },
      // Alias de compatibilidad con rutas anteriores
      {
        path: 'prestamos',
        redirectTo: 'historial',
        pathMatch: 'full'
      },
      {
        path: 'libros',
        redirectTo: 'notificaciones',
        pathMatch: 'full'
      },
      {
        path: '**',
        redirectTo: 'perfil'
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UsuarioRoutingModule { }
