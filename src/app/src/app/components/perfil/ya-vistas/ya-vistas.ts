import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import ICompra from '../../../interfaces/Compra';
import IPelicula from '../../../interfaces/Pelicula';
import { IResena } from '../../../interfaces/Comunidad';
import { Auth } from '../../../services/auth.service';
import { PerfilService } from '../../../services/perfil.service';
import { ResenaService } from '../../../services/resena.service';
import { Mensajes } from '../../../services/mensajes.service';
import { Estrellas } from '../../compartidos/estrellas/estrellas';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';
import { Icono } from '../../compartidos/icono/icono';

interface IPeliculaVista {
  pelicula: IPelicula;
  ultimaVez: string; // inicio de la última función que vio
  veces: number;
}

/*
  YA VISTAS: historial visual de las películas que el cliente ya vio,
  con su calificación (que puede cambiar desde acá mismo).
*/
@Component({
  imports: [DatePipe, RouterLink, Estrellas, ImagenRespaldo, Icono],
  selector: 'app-ya-vistas',
  templateUrl: './ya-vistas.html',
  styleUrl: './ya-vistas.scss',
})
export class YaVistas implements OnInit {
  private authS = inject(Auth);
  private perfilS = inject(PerfilService);
  private resenaS = inject(ResenaService);
  private mensajes = inject(Mensajes);

  cargando = signal(true);
  compras = signal<ICompra[]>([]);
  resenas = signal<IResena[]>([]);

  // Una tarjeta por película, de la más reciente a la más vieja
  vistas = computed<IPeliculaVista[]>(() => {
    const porPelicula = new Map<number, IPeliculaVista>();
    const ahora = new Date();

    for (const c of this.compras()) {
      const f = c.funciones;
      if (c.estado !== 'pagada' || !f?.peliculas || new Date(f.fin ?? f.inicio) > ahora) continue;

      const actual = porPelicula.get(f.pelicula_id);
      if (!actual) {
        porPelicula.set(f.pelicula_id, { pelicula: f.peliculas, ultimaVez: f.inicio, veces: 1 });
      } else {
        actual.veces++;
        if (f.inicio > actual.ultimaVez) actual.ultimaVez = f.inicio;
      }
    }

    return [...porPelicula.values()].sort((a, b) => b.ultimaVez.localeCompare(a.ultimaVez));
  });

  async ngOnInit() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) {
      const [compras, resenas] = await Promise.all([
        this.perfilS.obtenerCompras(perfil.id),
        this.perfilS.obtenerMisResenas(perfil.id),
      ]);
      this.compras.set(compras);
      this.resenas.set(resenas);
    }
    this.cargando.set(false);
  }

  miResena(peliculaId: number) {
    return this.resenas().find((r) => r.pelicula_id === peliculaId) ?? null;
  }

  // Cambiar las estrellas: guarda (o crea) la reseña sin perder el comentario
  async calificar(peliculaId: number, estrellas: number) {
    const perfil = this.authS.perfil();
    if (!perfil) return;

    const comentario = this.miResena(peliculaId)?.comentario ?? '';
    const ok = await this.resenaS.guardar(peliculaId, perfil.id, estrellas, comentario);

    if (!ok) {
      this.mensajes.error('No se pudo guardar la calificación.');
      return;
    }

    this.resenas.update((lista) => {
      const sinEsta = lista.filter((r) => r.pelicula_id !== peliculaId);
      return [...sinEsta, { pelicula_id: peliculaId, usuario_id: perfil.id, estrellas, comentario: comentario || null }];
    });
    this.mensajes.exito('Calificación guardada.');
  }
}
