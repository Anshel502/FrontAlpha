import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ApiService } from '../../../services/laravel.service';
import { Prestamo } from '../../../../models/alphaSystem.models';
import { LocalstorageService } from '../../../localstorage.service';
import { NotificationService } from '../../../services/notification.service';

interface NotificacionEntrega {
  titulo: string;
  diasRestantes: number;
  fechaEntrega: string;
}

interface PrestamoWithRelations extends Prestamo {
  usuario: { nombreUsr: string; apellidoP: string };
  libro: { titulo: string };
}

@Component({
  selector: 'app-lista-libros',
  standalone: false,
  templateUrl: './lista-libros.component.html',
  styleUrls: ['./lista-libros.component.scss']
})
export class ListaLibrosComponent implements OnInit {
  notificacionesEntrega: NotificacionEntrega[] = [];
  notificacionesReservas: any[] = [];
  idUsuario = 0;

  defaultAvatar = '../../../../assets/user_icon.png';
  fullName = '';
  profileImage = this.defaultAvatar;
  numeroDeLibrosLeidos = 0;

  constructor(
    private api: ApiService,
    private msg: MessageService,
    private localStorage: LocalstorageService,
    private notif: NotificationService
  ) {}

  ngOnInit(): void {
    const user = JSON.parse(this.localStorage.getItem('userData') || '{}');
    this.idUsuario = user?.idUsr || 0;

    this.fullName = [user?.nombreUsr, user?.apellidoP].filter(Boolean).join(' ');
    this.profileImage = user?.fotoUsr
      ? `http://localhost:8000/storage/${user.fotoUsr}`
      : this.defaultAvatar;

    if (this.idUsuario) {
      this.cargarDatosPrestamos();
      this.cargarNotificacionesReservas();
    }
  }

  private cargarDatosPrestamos(): void {
    this.api.getPrestamos().subscribe({
      next: (res: any) => {
        if (res?.estatus !== 1) {
          this.actualizarBadge();
          return;
        }

        const all: PrestamoWithRelations[] = res.data || [];
        const userLoans = all.filter(p => p.idUsuario === this.idUsuario);

        // Libros leídos = préstamos devueltos (alimenta la mascota)
        this.numeroDeLibrosLeidos = userLoans.filter(p => p.devuelto === 1).length;

        // Préstamos activos para calcular días restantes de entrega
        const activos = userLoans.filter(p => p.devuelto === 0);
        const hoy = new Date();

        this.notificacionesEntrega = activos.map((p: any) => {
          const fechaEntrega = new Date(p.fechaEntrega);
          const diffMs = fechaEntrega.getTime() - hoy.getTime();
          const diasRestantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          return {
            titulo: p.libro?.titulo || 'Libro desconocido',
            diasRestantes,
            fechaEntrega: p.fechaEntrega
          };
        });

        this.actualizarBadge();
      },
      error: () => this.actualizarBadge()
    });
  }

  cargarNotificacionesReservas(): void {
    this.api.getNotificaciones().subscribe({
      next: (res: any) => {
        if (res?.estatus === 1 && Array.isArray(res.data)) {
          this.notificacionesReservas = res.data;
        } else {
          this.notificacionesReservas = [];
        }
        this.actualizarBadge();
      },
      error: () => {
        this.notificacionesReservas = [];
        this.actualizarBadge();
      }
    });
  }

  marcarComoLeida(idNotificacion: number): void {
    this.api.marcarNotificacionLeida(idNotificacion).subscribe({
      next: () => {
        const item = this.notificacionesReservas.find(n => n.idNotificacion === idNotificacion);
        if (item) {
          item.leida = 1;
        }
        this.actualizarBadge();
        this.msg.add({
          severity: 'success',
          summary: 'Notificación leída',
          detail: 'El aviso se marcó como leído.'
        });
      },
      error: () => {
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo actualizar la notificación.'
        });
      }
    });
  }

  private actualizarBadge(): void {
    const hayEntregasUrgentes = this.notificacionesEntrega.some(n => n.diasRestantes <= 2);
    const hayReservasSinLeer = this.notificacionesReservas.some(n => !n.leida);
    this.notif.setHayNotificaciones(hayEntregasUrgentes || hayReservasSinLeer);
  }

  getMascotaUrl(leidos: number): string {
    if (leidos === 0) {
      return 'https://i.pinimg.com/originals/b0/9e/26/b09e26e1606cbbd48544b7647990478b.gif';
    } else if (leidos <= 5) {
      return 'https://i.pinimg.com/originals/d6/f0/66/d6f066135569003d54122967dad078a4.gif';
    } else if (leidos <= 10) {
      return 'https://i.pinimg.com/originals/4f/45/4c/4f454c1341a7c4e171f1946187e64021.gif';
    } else if (leidos <= 15) {
      return 'https://i.pinimg.com/originals/ac/47/81/ac478110bb7572eb31d8e7c323decef3.gif';
    } else if (leidos <= 20) {
      return 'https://i.pinimg.com/originals/99/1b/48/991b488e390ba8dbeeb285149129a41b.gif';
    } else {
      return 'https://i.pinimg.com/originals/99/75/ec/9975ec55b726191ab2ceacdea18e916c.gif';
    }
  }
}
