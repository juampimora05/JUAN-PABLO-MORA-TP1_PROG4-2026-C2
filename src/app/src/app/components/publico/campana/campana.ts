import { Component, computed, ElementRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import { INotificacion, NotificacionService } from '../../../services/notificacion.service';
import { Icono } from '../../compartidos/icono/icono';

/*
  CAMPANITA DE NOTIFICACIONES (barra superior)
  Muestra cuántas hay sin leer y, al abrirla, la lista.
  Se cierra al hacer clic afuera (escuchamos los clics del documento con "host").
*/
@Component({
  imports: [DatePipe, Icono],
  selector: 'app-campana',
  templateUrl: './campana.html',
  styleUrl: './campana.scss',
  host: { '(document:click)': 'clicAfuera($event)' },
})
export class Campana implements OnInit, OnDestroy {
  private authS = inject(Auth);
  private router = inject(Router);
  private elemento = inject(ElementRef);
  notificacionS = inject(NotificacionService);

  abierta = signal(false);
  sinLeer = computed(() => this.notificacionS.lista().filter((n) => !n.leida).length);

  async ngOnInit() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) await this.notificacionS.cargar(perfil.id);
  }

  ngOnDestroy() {
    this.notificacionS.detener();
  }

  alternar() {
    this.abierta.set(!this.abierta());
    const perfil = this.authS.perfil();
    if (this.abierta() && perfil) this.notificacionS.marcarLeidas(perfil.id);
  }

  ir(n: INotificacion) {
    this.abierta.set(false);
    if (n.enlace) this.router.navigateByUrl(n.enlace);
  }

  clicAfuera(evento: MouseEvent) {
    if (this.abierta() && !this.elemento.nativeElement.contains(evento.target)) {
      this.abierta.set(false);
    }
  }
}
