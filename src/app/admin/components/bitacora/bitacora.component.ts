import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { MessageService } from 'primeng/api';

export interface RegistroBitacora {
  idBitacora: number;
  idUsuario: number | null;
  usuario_nombre: string;
  accion: string;
  modulo: string;
  registro_id: string | null;
  detalle: string;
  ip: string | null;
  created_at: string;
}

@Component({
  selector: 'app-bitacora',
  templateUrl: './bitacora.component.html',
  standalone: false,
})
export class BitacoraComponent implements OnInit {
  registros: RegistroBitacora[] = [];
  registrosFiltrados: RegistroBitacora[] = [];
  cargando = false;

  filtroModulo = '';
  filtroAccion = '';
  textoBusqueda = '';

  modulos = [
    { label: 'Todos los módulos', value: '' },
    { label: 'Libro', value: 'Libro' },
    { label: 'Usuario', value: 'Usuario' },
    { label: 'Préstamo', value: 'Préstamo' },
    { label: 'Multa', value: 'Multa' },
  ];

  acciones = [
    { label: 'Todas las acciones', value: '' },
    { label: 'CREAR', value: 'CREAR' },
    { label: 'EDITAR', value: 'EDITAR' },
    { label: 'ELIMINAR', value: 'ELIMINAR' },
    { label: 'DEVOLUCION', value: 'DEVOLUCION' },
    { label: 'COBRO_MULTA', value: 'COBRO_MULTA' },
    { label: 'RESTAURAR', value: 'RESTAURAR' },
  ];

  private readonly apiUrl = 'http://localhost:8000/api/bitacora';

  constructor(
    private http: HttpClient,
    private msg: MessageService
  ) {}

  ngOnInit(): void {
    this.cargarBitacora();
  }

  cargarBitacora(): void {
    this.cargando = true;
    let params = new HttpParams();
    if (this.filtroModulo) params = params.set('modulo', this.filtroModulo);
    if (this.filtroAccion) params = params.set('accion', this.filtroAccion);

    this.http.get<any>(this.apiUrl, { params }).subscribe({
      next: (res) => {
        this.registros = res?.data ?? [];
        this.aplicarBusqueda();
        this.cargando = false;
      },
      error: () => {
        this.msg.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo cargar la bitácora de auditoría.',
        });
        this.cargando = false;
      },
    });
  }

  aplicarBusqueda(): void {
    const q = this.textoBusqueda.trim().toLowerCase();
    if (!q) {
      this.registrosFiltrados = [...this.registros];
      return;
    }
    this.registrosFiltrados = this.registros.filter(
      (r) =>
        r.usuario_nombre?.toLowerCase().includes(q) ||
        r.detalle?.toLowerCase().includes(q) ||
        r.modulo?.toLowerCase().includes(q) ||
        r.accion?.toLowerCase().includes(q) ||
        (r.registro_id ?? '').toLowerCase().includes(q)
    );
  }

  getSeverity(accion: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (accion) {
      case 'CREAR':
        return 'success';
      case 'EDITAR':
      case 'RESTAURAR':
        return 'info';
      case 'DEVOLUCION':
      case 'COBRO_MULTA':
        return 'warn';
      case 'ELIMINAR':
        return 'danger';
      default:
        return 'secondary';
    }
  }
}
