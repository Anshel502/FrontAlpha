import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type RolSistema = 'bibliotecario' | 'usuario' | 'lector';

@Injectable({
  providedIn: 'root'
})
export class ReingenieriaService {
  // Ajusta a 8000 si liberaste ese puerto, o déjalo en 8080 según tu docker-compose.yml
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  // =========================================================================
  // 1. GESTIÓN DE ROLES (1 = bibliotecario, 2 = usuario, 3 = lector)
  // =========================================================================
  getUsuarioActual(): any {
    const raw = localStorage.getItem('user') || localStorage.getItem('usuario');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  getRol(): RolSistema {
    const user = this.getUsuarioActual();
    const idTipo = Number(user?.idTipoUsr ?? 3);
    if (idTipo === 1) return 'bibliotecario';
    if (idTipo === 2) return 'usuario';
    return 'lector';
  }

  tieneRol(rolesPermitidos: RolSistema[]): boolean {
    return rolesPermitidos.includes(this.getRol());
  }

  esBibliotecario(): boolean {
    return this.getRol() === 'bibliotecario';
  }

  esUsuario(): boolean {
    return this.getRol() === 'usuario';
  }

  esLector(): boolean {
    return this.getRol() === 'lector';
  }

  // =========================================================================
  // 2. RESERVAS Y NOTIFICACIONES
  // =========================================================================
  getReservas(): Observable<any> {
    return this.http.get(`${this.apiUrl}/reservas`);
  }

  crearReserva(idLibro: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reservas`, { idLibro });
  }

  cancelarReserva(idReserva: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/reservas/${idReserva}/cancelar`, {});
  }

  getNotificaciones(): Observable<any> {
    return this.http.get(`${this.apiUrl}/notificaciones`);
  }

  marcarNotificacionLeida(idNotificacion: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/notificaciones/${idNotificacion}/leer`, {});
  }

  // =========================================================================
  // 3. DASHBOARD ESTADÍSTICO Y EXPORTACIÓN PDF / EXCEL
  // =========================================================================
  getEstadisticasDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/estadisticas`);
  }

  descargarExcel(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/dashboard/exportar-excel`, {
      responseType: 'blob'
    });
  }

  descargarPdf(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/dashboard/exportar-pdf`, {
      responseType: 'blob'
    });
  }

  // =========================================================================
  // 4. MÓDULO YAEL: HISTORIAL Y RESEÑAS DE LIBROS
  // =========================================================================
  getResenasLibro(isbn: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/libros/${isbn}/resenas`);
  }

  guardarResena(isbn: string, calificacion: number, comentario: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/libros/${isbn}/resenas`, {
      calificacion,
      comentario
    });
  }

  eliminarResena(idResena: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/resenas/${idResena}`);
  }

  getMiHistorial(): Observable<any> {
    return this.http.get(`${this.apiUrl}/mi-historial`);
  }
}
