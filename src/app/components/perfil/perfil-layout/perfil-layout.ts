import { Component, inject, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { Auth } from '../../../services/auth.service';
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
  }

  iniciales() {
    const p = this.authS.perfil();
    return p ? `${p.nombre.charAt(0)}${p.apellido.charAt(0)}` : '';
  }
}
