import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Auth } from '../../../services/auth.service';
import { PushService } from '../../../services/push.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Icono } from '../../compartidos/icono/icono';
import { NombreIcono } from '../../compartidos/icono/iconos';

/*
  PERFIL (layout con rutas hijas)
  Arriba, el "carnet de socio" con puntos y crédito; abajo, las secciones.
  Los puntos y el crédito salen del perfil (tabla usuarios), que se recarga
  al entrar para que estén al día después de una compra.
*/
@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CurrencyPipe, Icono],
  selector: 'app-perfil-layout',
  templateUrl: './perfil-layout.html',
  styleUrl: './perfil-layout.scss',
})
export class PerfilLayout implements OnInit {
  authS = inject(Auth);
  pushS = inject(PushService);
  private mensajes = inject(Mensajes);

  trabajando = signal(false);

  readonly secciones: { ruta: string; nombre: string; icono: NombreIcono; exacta: boolean }[] = [
    { ruta: '/perfil', nombre: 'Mis entradas', icono: 'entrada', exacta: true },
    { ruta: '/perfil/vistas', nombre: 'Ya vistas', icono: 'pelicula', exacta: false },
    { ruta: '/perfil/espera', nombre: 'Listas de espera', icono: 'reloj', exacta: false },
    { ruta: '/perfil/puntos', nombre: 'Puntos', icono: 'estrella', exacta: false },
    { ruta: '/perfil/credito', nombre: 'Crédito', icono: 'grafico', exacta: false },
    { ruta: '/perfil/propuesta', nombre: 'Proponer película', icono: 'mas', exacta: false },
  ];

  async ngOnInit() {
    await this.authS.recargarPerfil();
    await this.pushS.comprobar();
  }

  // =====================================================
  // AVISOS PUSH EN ESTE DISPOSITIVO
  // =====================================================
  async activarAvisos() {
    this.trabajando.set(true);
    const ok = await this.pushS.activar();
    this.trabajando.set(false);

    if (ok) this.mensajes.exito('Listo: te vamos a avisar en este dispositivo.');
    else if (this.pushS.estado() === 'bloqueado') this.mensajes.error('Bloqueaste los avisos. Habilitalos en la configuración del navegador.');
    else this.mensajes.error('No se pudieron activar los avisos.');
  }

  async desactivarAvisos() {
    await this.pushS.desactivar();
    this.mensajes.info('Desactivaste los avisos en este dispositivo.');
  }

  async probarAvisos() {
    this.trabajando.set(true);
    try {
      const enviadas = await this.pushS.probar();
      if (enviadas > 0) this.mensajes.exito('Te mandamos un aviso de prueba.');
      else this.mensajes.error('No encontramos este dispositivo: desactivá y volvé a activar los avisos.');
    } catch {
      // El interceptor ya mostró el error
    }
    this.trabajando.set(false);
  }

  iniciales() {
    const p = this.authS.perfil();
    return p ? `${p.nombre.charAt(0)}${p.apellido.charAt(0)}` : '';
  }
}
