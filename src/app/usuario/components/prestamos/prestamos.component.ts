import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../../services/laravel.service';
import { LocalstorageService } from '../../../localstorage.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-usuario-prestamos',
  templateUrl: './prestamos.component.html',
  styleUrls: ['./prestamos.component.scss'],
  standalone: false,
})
export class PrestamosComponent implements OnInit {
  private readonly API_BASE = 'http://localhost:8000';

  fullName = '';
  profileImage = 'assets/user_icon.png';
  rol = '';
  idUsuario = 0;

  loading = true;
  busqueda = '';
  tabActiva: 'historial' | 'reservas' = 'historial';

  historialLibros: any[] = [];
  reservas: any[] = [];
  notificaciones: any[] = [];

  // Estado del formulario de reseña (Módulo Yael)
  libroSeleccionado: any = null;
  calificacionForm = 5;
  comentarioForm = '';
  guardandoResena = false;

  get librosFiltrados(): any[] {
    const term = this.busqueda.trim().toLowerCase();
    if (!term) return this.historialLibros;
    return this.historialLibros.filter((item) =>
      (item.titulo || '').toLowerCase().includes(term) ||
      (item.autor || '').toLowerCase().includes(term)
    );
  }

  get notificacionesNoLeidas(): any[] {
    return this.notificaciones.filter((n) => !n.leida);
  }

  constructor(
    private api: ApiService,
    private msg: MessageService,
    private localStorage: LocalstorageService
  ) {}

  ngOnInit(): void {
    this.loadUser();
    this.loadHistorial();
    this.loadReservasYNotificaciones();
  }

  private loadUser(): void {
    const raw = this.localStorage.getItem('userData');
    if (!raw) return;

    const user = JSON.parse(raw);
    this.idUsuario = user.idUsr;
    this.fullName = `${user.nombreUsr} ${user.apellidoP} ${user.apellidoM || ''}`.trim();
    this.rol = user.nombreTipo ?? 'Usuario';

    if (user.fotoUsr) {
      this.profileImage = this.buildStorageUrl(user.fotoUsr);
    }
  }

  loadHistorial(): void {
    this.loading = true;
    this.api.getMiHistorial().subscribe({
      next: (res: any) => {
        if (res?.estatus === 1 && Array.isArray(res.data)) {
          const seen = new Set<string>();
          const uniques: any[] = [];

          for (const prestamo of res.data) {
            const libro = prestamo.libro;
            const isbn = String(prestamo.idLibro ?? '');
            if (libro && isbn && !seen.has(isbn)) {
              seen.add(isbn);
              uniques.push({
                isbn,
                titulo: libro.titulo,
                autor: libro.autor,
                fotoUsr: libro.fotoUsr ?? null,
                fechaPrestamo: prestamo.fechaPrestamo,
                devuelto: prestamo.devuelto,
                mi_resena: prestamo.mi_resena ?? null,
              });
            }
          }
          this.historialLibros = uniques;
        }
        this.loading = false;
      },
      error: () => {
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo cargar tu historial de préstamos.',
        });
        this.loading = false;
      },
    });
  }

  loadReservasYNotificaciones(): void {
    this.api.getReservas().subscribe({
      next: (res: any) => {
        if (res?.estatus === 1) this.reservas = res.data ?? [];
      },
    });

    this.api.getNotificaciones().subscribe({
      next: (res: any) => {
        if (res?.estatus === 1) this.notificaciones = res.data ?? [];
      },
    });
  }

  // --- MÓDULO YAEL: RESEÑAS DESDE HISTORIAL ---
  abrirResena(item: any): void {
    this.libroSeleccionado = item;
    this.calificacionForm = item.mi_resena?.calificacion ?? 5;
    this.comentarioForm = item.mi_resena?.comentario ?? '';
  }

  cerrarResena(): void {
    this.libroSeleccionado = null;
    this.comentarioForm = '';
  }

  guardarResena(): void {
    if (!this.libroSeleccionado || !this.comentarioForm.trim() || this.guardandoResena) return;
    this.guardandoResena = true;

    this.api.guardarResena(this.libroSeleccionado.isbn, this.calificacionForm, this.comentarioForm.trim())
      .subscribe({
        next: (res: any) => {
          this.guardandoResena = false;
          if (res?.estatus === 1) {
            this.msg.add({
              severity: 'success',
              summary: 'Reseña guardada',
              detail: `Calificaste "${this.libroSeleccionado.titulo}" con ${this.calificacionForm} estrellas.`,
            });
            this.cerrarResena();
            this.loadHistorial();
          }
        },
        error: () => {
          this.guardandoResena = false;
          this.msg.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo guardar tu reseña.',
          });
        },
      });
  }

  // --- RESERVAS Y NOTIFICACIONES ---
  cancelarReserva(idReserva: number): void {
    this.api.cancelarReserva(idReserva).subscribe({
      next: () => {
        this.msg.add({ severity: 'info', summary: 'Reserva cancelada', detail: 'Se canceló tu apartado.' });
        this.loadReservasYNotificaciones();
      },
    });
  }

  marcarNotificacionLeida(idNotificacion: number): void {
    this.api.marcarNotificacionLeida(idNotificacion).subscribe({
      next: () => this.loadReservasYNotificaciones(),
    });
  }

  private buildStorageUrl(path: string): string {
    if (!path) return 'assets/book_icon.png';
    if (/^https?:\/\//i.test(path)) return path;
    const clean = path.split('/').map(encodeURIComponent).join('/');
    return `${this.API_BASE}/storage/${clean}`;
  }

  coverUrl(fotoUsr: string | null): string {
    return fotoUsr ? this.buildStorageUrl(fotoUsr) : 'assets/book_icon.png';
  }

  replaceWithFallback(ev: Event): void {
    const img = ev.target as HTMLImageElement;
    if (img) img.src = 'assets/book_icon.png';
  }
}
