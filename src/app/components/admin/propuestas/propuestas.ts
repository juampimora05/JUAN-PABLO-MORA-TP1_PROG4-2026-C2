import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';

import { IPropuestaAdmin, PropuestaService } from '../../../services/propuesta.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Confirmacion } from '../../../services/confirmacion.service';
import { Auth } from '../../../services/auth.service';
import { Icono } from '../../compartidos/icono/icono';

type Filtro = 'pendiente' | 'aceptada' | 'rechazada' | 'todas';

/*
  PROPUESTAS DE PELÍCULAS (P9, A9)
  Aceptar: marca la propuesta y abre "Nueva película" con el título y la descripción.
  Rechazar: marca la propuesta. En los dos casos, la base avisa al cliente (trigger).
*/
@Component({
  imports: [DatePipe, Icono],
  selector: 'app-propuestas',
  templateUrl: './propuestas.html',
  styleUrl: './propuestas.scss',
})
export class Propuestas implements OnInit {
  private propuestaS = inject(PropuestaService);
  private mensajes = inject(Mensajes);
  private confirmacion = inject(Confirmacion);
  private router = inject(Router);
  authS = inject(Auth);

  cargando = signal(true);
  propuestas = signal<IPropuestaAdmin[]>([]);
  filtro = signal<Filtro>('pendiente');

  readonly filtros: { valor: Filtro; texto: string }[] = [
    { valor: 'pendiente', texto: 'Sin responder' },
    { valor: 'aceptada', texto: 'Aceptadas' },
    { valor: 'rechazada', texto: 'Rechazadas' },
    { valor: 'todas', texto: 'Todas' },
  ];

  visibles = computed(() =>
    this.filtro() === 'todas' ? this.propuestas() : this.propuestas().filter((p) => p.estado === this.filtro()),
  );

  cantidad(filtro: Filtro) {
    return filtro === 'todas' ? this.propuestas().length : this.propuestas().filter((p) => p.estado === filtro).length;
  }

  async ngOnInit() {
    await this.cargar();
  }

  private async cargar() {
    this.propuestas.set(await this.propuestaS.obtenerTodas());
    this.cargando.set(false);
  }

  async aceptar(p: IPropuestaAdmin) {
    const puedeCrear = this.authS.tienePermiso('peliculas');
    const ok = await this.confirmacion.preguntar(
      'Aceptar propuesta',
      `Se le avisa a ${p.usuarios?.nombre ?? 'el cliente'} que "${p.titulo}" va a llegar a Gran Sala.` +
        (puedeCrear ? ' Después se abre el formulario de nueva película con los datos precargados.' : ''),
      'Aceptar',
    );
    if (!ok) return;

    if (!(await this.propuestaS.responder(p.id!, 'aceptada'))) {
      this.mensajes.error('No se pudo responder la propuesta.');
      return;
    }

    this.mensajes.exito('Propuesta aceptada.');
    if (puedeCrear) {
      this.router.navigate(['/admin/peliculas'], {
        queryParams: { propuestaTitulo: p.titulo, propuestaSinopsis: p.descripcion },
      });
    } else {
      await this.cargar();
    }
  }

  async rechazar(p: IPropuestaAdmin) {
    const ok = await this.confirmacion.preguntar(
      'Rechazar propuesta',
      `Se le avisa a ${p.usuarios?.nombre ?? 'el cliente'} que por ahora no se va a programar "${p.titulo}". Después puede proponer otra.`,
      'Rechazar',
    );
    if (!ok) return;

    if (await this.propuestaS.responder(p.id!, 'rechazada')) {
      this.mensajes.exito('Propuesta rechazada.');
      await this.cargar();
    } else {
      this.mensajes.error('No se pudo responder la propuesta.');
    }
  }
}
