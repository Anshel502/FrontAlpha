import { Component, OnDestroy, OnInit } from '@angular/core';
import { LocalstorageService } from '../../../localstorage.service';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import {
  trigger,
  transition,
  style,
  animate,
  query,
  group
} from '@angular/animations';
import { HttpLaravelService } from '../../../acceso/services/http.service';
import { AnimationOptions } from 'ngx-lottie';

export interface User {
  idUsr: number;
  nombreUsr: string;
  apellidoP: string;
  apellidoM?: string;
  fotoUsr: string;
  correoUsr: string;
  contrasena: string;
  idTipoUsr: number;
  idEstadoUsr: number;
  token?: string;
}

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  standalone: false,
  animations: [
    trigger('routeAnimations', [
      transition('* <=> *', [
        query(':enter, :leave', style({ position: 'absolute', width: '100%' }), { optional: true }),
        group([
          query(':leave', [
            style({ opacity: 1 }),
            animate('300ms ease-out', style({ opacity: 0 }))
          ], { optional: true }),
          query(':enter', [
            style({ opacity: 0 }),
            animate('300ms ease-out', style({ opacity: 1 }))
          ], { optional: true }),
        ])
      ])
    ]),
    trigger('fadeInOut', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0 }))
      ])
    ])
  ]
})
export class NavbarComponent implements OnInit, OnDestroy {
  user: User | null = null;
  searchTerm = '';
  logoutInProgress = false;

  options: AnimationOptions = {
    path: 'assets/cargar.json',
    loop: true,
    autoplay: true
  };

  gato: AnimationOptions = {
    path: 'assets/cat.json',
    loop: true,
    autoplay: true
  };

  mensajes: string[] = [
    'Tip: Recuerda devolver los libros antes de su fecha límite para evitar multas.',
    '¿Ya leíste un libro? Califícalo con estrellas y deja tu reseña en Historial y Reseñas.',
    'Multas activas impiden nuevos préstamos. ¡Paga a tiempo!',
    'No olvides revisar la sinopsis y las opiniones de otros lectores antes de elegir un libro.',
    'Puedes tomar prestado un libro hasta por 30 días. Después se activa la multa.',
    'Tip: Usa el buscador para encontrar libros por título, autor o ISBN.',
    '¿Un libro está agotado? Entra a su ficha y apártalo; te avisaremos cuando sea devuelto.',
    'Alpha System registra todos tus préstamos y reservas de forma segura.'
  ];

  mensajeActual = '';
  visible = false;
  letraMostrada = '';
  private typingInterval: any;
  private cycleTimeout: any;

  constructor(
    private localStorage: LocalstorageService,
    private messageService: MessageService,
    private router: Router,
    private httpService: HttpLaravelService
  ) {}

  ngOnInit(): void {
    const userData = this.localStorage.getItem('userData');
    if (userData) {
      try {
        this.user = JSON.parse(userData);
      } catch {
        this.user = null;
      }
    }

    if (typeof window !== 'undefined') {
      this.iniciarCicloMensajes();
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.typingInterval);
    clearTimeout(this.cycleTimeout);
  }

  esBibliotecario(): boolean {
    return Number(this.user?.idTipoUsr) === 1;
  }

  esUsuarioOLector(): boolean {
    const tipo = Number(this.user?.idTipoUsr);
    return tipo === 2 || tipo === 3;
  }

  logout(): void {
    this.logoutInProgress = true;

    this.httpService.logout().subscribe({
      next: (res: any) => {
        const msg = res?.message || 'Sesión cerrada';
        this.localStorage.clean();
        this.user = null;
        this.logoutInProgress = false;

        this.messageService.add({
          severity: 'success',
          summary: 'Sesión cerrada',
          detail: msg,
        });

        this.router.navigate(['/login']);
      },
      error: () => {
        this.localStorage.clean();
        this.user = null;
        this.logoutInProgress = false;

        this.messageService.add({
          severity: 'success',
          summary: 'Sesión cerrada',
          detail: 'Tu sesión local ha sido cerrada.',
        });

        this.router.navigate(['/login']);
      }
    });
  }

  search(): void {
    const q = this.searchTerm.trim();
    if (q) {
      this.router.navigate(['/catalogo', 'buscar', q]);
    } else {
      this.router.navigate(['/catalogo']);
    }
  }

  mostrarMensajeAleatorio(): void {
    const mensaje = this.mensajes[Math.floor(Math.random() * this.mensajes.length)];
    if (!mensaje) return;

    this.letraMostrada = '';
    this.mensajeActual = mensaje;
    this.visible = true;

    let i = 0;
    clearInterval(this.typingInterval);
    this.typingInterval = setInterval(() => {
      if (i < mensaje.length) {
        this.letraMostrada += mensaje.charAt(i);
        i++;
      } else {
        clearInterval(this.typingInterval);
        setTimeout(() => this.ocultarMensaje(), 5000);
      }
    }, 50);
  }

  ocultarMensaje(): void {
    this.visible = false;
    this.letraMostrada = '';
  }

  private obtenerTiempoRandom(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min)) + min;
  }

  iniciarCicloMensajes(): void {
    const delay = this.obtenerTiempoRandom(30000, 60000);
    this.cycleTimeout = setTimeout(() => {
      if (!this.visible) {
        this.mostrarMensajeAleatorio();
      }
      this.iniciarCicloMensajes();
    }, delay);
  }
}
