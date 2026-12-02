import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { EsperaService, IMiEspera } from '../../../services/espera.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Icono } from '../../compartidos/icono/icono';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';

/*
  MIS LISTAS DE ESPERA (K5): en qué funciones agotadas estoy anotado y en qué posición.
  Si me toca el turno, tengo 15 minutos para comprar (cuenta regresiva).
*/
@Component({
  imports: [DatePipe, RouterLink, Icono, ImagenRespaldo],
  selector: 'app-mis-esperas',
  templateUrl: './mis-esperas.html',
  styleUrl: './mis-esperas.scss',
})
export class MisEsperas implements OnInit, OnDestroy {
  private esperaS = inject(EsperaService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);

  cargando = signal(true);
  esperas = signal<IMiEspera[]>([]);
  ahora = signal(Date.now());
  private reloj?: ReturnType<typeof setInterval>;

  async ngOnInit() {
    await this.cargar();
    this.cargando.set(false);

    // La cuenta regresiva se actualiza cada segundo; al vencer, recargamos (pasa el turno)
    this.reloj = setInterval(() => {
      this.ahora.set(Date.now());
      if (this.esperas().some((e) => e.vence_en && new Date(e.vence_en).getTime() <= this.ahora())) {
        this.cargar();
      }
    }, 1000);
  }

  ngOnDestroy() {
    clearInterval(this.reloj);
  }

  private async cargar() {
    this.esperas.set(await this.esperaS.misEsperas());
  }

  // "12:05" que quedan del turno
  restante(e: IMiEspera) {
    const ms = Math.max(0, new Date(e.vence_en!).getTime() - this.ahora());
    const minutos = Math.floor(ms / 60000);
    const segundos = Math.floor((ms % 60000) / 1000);
    return `${minutos}:${segundos.toString().padStart(2, '0')}`;
  }

  async salir(e: IMiEspera) {
    const ok = await this.confirmacion.preguntar(
      'Salir de la lista',
      `Dejás tu lugar en la lista de "${e.titulo}". Si volvés a anotarte, quedás al final.`,
      'Salir de la lista',
    );
    if (!ok) return;

    if (await this.esperaS.salir(e.funcion_id)) {
      this.mensajes.exito('Saliste de la lista de espera.');
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo salir de la lista.');
    }
  }
}
