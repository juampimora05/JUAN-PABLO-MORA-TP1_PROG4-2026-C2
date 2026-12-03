import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

import IPelicula, { IPuntaje } from '../../../interfaces/Pelicula';
import IFuncion from '../../../interfaces/Funcion';
import { Auth } from '../../../services/auth.service';
import { Busqueda } from '../../../services/busqueda.service';
import { PeliculaService } from '../../../services/pelicula.service';
import { ResenaService } from '../../../services/resena.service';
import { AlertaService } from '../../../services/alerta.service';
import { Mensajes } from '../../../services/mensajes.service';
import { FuncionService } from '../../../services/funcion.service';
import { Icono } from '../../compartidos/icono/icono';
import { Estrellas } from '../../compartidos/estrellas/estrellas';
import { Fotograma } from '../../publico/fotograma/fotograma';
import { TiraEntradas } from '../../publico/tira-entradas/tira-entradas';
import { ImagenRespaldo } from '../../../directivas/imagen-respaldo';
import { NavegacionTeclado } from '../../../directivas/navegacion-teclado';
import { DuracionPipe } from '../../../pipes/duracion-pipe';
import { estaEstrenada, estadoVenta, normalizar, puedeComprarPorEdad } from '../../../utilidades/venta';
import { EsperaService } from '../../../services/espera.service';

/*
  CARTELERA: "LA CABINA DE PROYECCIÓN"
  - La pantalla proyecta la película que está "en el proyector".
  - Las latas filtran el rollo por género.
  - El rollo es la lista de películas: tocar un fotograma lo carga en el proyector.
  - La tira de entradas muestra los horarios de la película proyectada.
*/
@Component({
  imports: [RouterLink, DatePipe, Icono, Estrellas, Fotograma, TiraEntradas, ImagenRespaldo, NavegacionTeclado, DuracionPipe],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  authS = inject(Auth);
  esperaS = inject(EsperaService);
  busqueda = inject(Busqueda);
  private router = inject(Router);
  private peliculaS = inject(PeliculaService);
  private resenaS = inject(ResenaService);
  private alertaS = inject(AlertaService);
  private mensajes = inject(Mensajes);
  private funcionS = inject(FuncionService);

  peliculas = signal<IPelicula[]>([]);
  puntajes = signal(new Map<number, IPuntaje>());
  masVendidasIds = signal<number[]>([]);
  generosElegidos = signal<string[]>([]);
  alertas = signal(new Set<number>());
  cargando = signal(true);

  // ---------- Listas calculadas (se actualizan solas) ----------
  enCartelera = computed(() => this.peliculas().filter((p) => estaEstrenada(p)));
  proximamente = computed(() => this.peliculas().filter((p) => !estaEstrenada(p)));

  // Géneros que existen en la cartelera (para los botones de filtro)
  generosDisponibles = computed(() =>
    [...new Set(this.enCartelera().flatMap((p) => p.genero))].sort(),
  );

  hayFiltros = computed(() => this.busqueda.texto().trim() !== '' || this.generosElegidos().length > 0);

  // Buscador (título o género, sin importar tildes) + géneros elegidos
  filtradas = computed(() => {
    const texto = normalizar(this.busqueda.texto());
    const generos = this.generosElegidos();

    return this.enCartelera().filter((p) => {
      const coincideTexto =
        !texto ||
        normalizar(p.titulo).includes(texto) ||
        p.genero.some((g) => normalizar(g).includes(texto));

      // Una película tiene varios géneros: alcanza con que tenga uno de los elegidos
      const coincideGenero = generos.length === 0 || p.genero.some((g) => generos.includes(g));

      return coincideTexto && coincideGenero;
    });
  });

  // Rollo ordenado de la más vendida a la menos vendida.
  // Las que no vendieron ninguna entrada quedan al final, por orden alfabético.
  ordenadas = computed(() => {
    const ranking = this.masVendidasIds();

    return [...this.filtradas()].sort((a, b) => {
      const posA = ranking.indexOf(a.id!);
      const posB = ranking.indexOf(b.id!);
      // indexOf devuelve -1 si no tiene ventas: la mandamos al final
      const ordenA = posA === -1 ? ranking.length : posA;
      const ordenB = posB === -1 ? ranking.length : posB;
      return ordenA - ordenB;
    });
  });

  // Las 3 más vendidas (mail del 16/01: van primero)
  top3 = computed(() =>
    this.masVendidasIds()
      .map((id) => this.enCartelera().find((p) => p.id === id))
      .filter((p): p is IPelicula => !!p)
      .slice(0, 3),
  );

  // Película grande de arriba: la más vendida o la primera de la cartelera
  destacada = computed(() => this.top3()[0] ?? this.enCartelera()[0] ?? null);

  // ---------- Proyector ----------
  // Id de la película que eligió el usuario (null = la destacada)
  idEnProyector = signal<number | null>(null);
  funcionesProyector = signal<IFuncion[]>([]);
  vendidasProyector = signal(new Map<number, number>());

  enProyector = computed(
    () => this.peliculas().find((p) => p.id === this.idEnProyector()) ?? this.destacada(),
  );

  // Se puede comprar si ya está a la venta y la edad del usuario lo permite
  compraBloqueada = computed(() => {
    const peli = this.enProyector();
    if (!peli) return true;
    const perfil = this.authS.perfil();
    const porEdad = !!perfil && !puedeComprarPorEdad(perfil.cumpleanos, peli.clasificacion);
    return estadoVenta(peli) === 'proximamente' || porEdad;
  });

  async ngOnInit() {
    // Sin await: no hace falta esperar la revisión de avisos para mostrar la cartelera
    this.alertaS.procesarAvisos();

    const [peliculas, puntajes, masVendidas] = await Promise.all([
      this.peliculaS.obtenerActivas(),
      this.resenaS.obtenerPuntajes(),
      this.peliculaS.obtenerMasVendidas(),
    ]);

    this.peliculas.set(peliculas);
    this.puntajes.set(puntajes);
    this.masVendidasIds.set(masVendidas);
    this.cargando.set(false);

    // Cargamos los horarios de la película que arranca en el proyector
    const inicial = this.enProyector();
    if (inicial) await this.cargarHorarios(inicial);

    const perfil = await this.authS.cargarPerfil();
    if (perfil) {
      this.alertas.set(await this.alertaS.obtenerMias(perfil.id));
    }
  }

  // ---------- Proyector y rollo ----------
  rankingDe(peli: IPelicula): number | null {
    const posicion = this.top3().findIndex((p) => p.id === peli.id);
    return posicion >= 0 ? posicion + 1 : null;
  }

  async proyectar(peli: IPelicula) {
    if (peli.id === this.enProyector()?.id) return;
    this.idEnProyector.set(peli.id!);
    await this.cargarHorarios(peli);
  }

  // Flechas del teclado o botones: pasa al fotograma anterior o siguiente
  moverRollo(direccion: number) {
    const lista = this.ordenadas();
    if (lista.length === 0) return;

    const actual = lista.findIndex((p) => p.id === this.enProyector()?.id);
    const siguiente = lista[(actual + direccion + lista.length) % lista.length];

    this.proyectar(siguiente);
    document.getElementById('fotograma-' + siguiente.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  private async cargarHorarios(peli: IPelicula) {
    const funciones = await this.funcionS.obtenerProximasDePelicula(peli.id!);
    // Solo las próximas 8 en la cartelera; el detalle muestra todas
    const primeras = funciones.slice(0, 8);
    this.funcionesProyector.set(primeras);
    this.vendidasProyector.set(await this.funcionS.obtenerVendidas(primeras.map((f) => f.id!)));
  }

  arrancarEntrada(funcion: IFuncion) {
    this.router.navigate(['/comprar', funcion.id]);
  }

  // ---------- Filtros (latas) ----------
  alternarGenero(genero: string) {
    this.generosElegidos.update((actuales) =>
      actuales.includes(genero) ? actuales.filter((g) => g !== genero) : [...actuales, genero],
    );
  }

  irATira() {
    document.getElementById('tira')?.scrollIntoView({ behavior: 'smooth' });
  }

  irAEnCamino() {
    document.getElementById('en-camino')?.scrollIntoView({ behavior: 'smooth' });
  }

  limpiarFiltros() {
    this.generosElegidos.set([]);
    this.busqueda.texto.set('');
  }

  // ---------- Próximamente ----------
  enPreventa(peli: IPelicula) {
    return estadoVenta(peli) === 'preventa';
  }

  async alternarAlerta(peli: IPelicula) {
    const perfil = this.authS.perfil();

    if (!perfil) {
      this.mensajes.info('Iniciá sesión para recibir un aviso cuando salga a la venta.');
      this.router.navigate(['/auth/login']);
      return;
    }

    const activa = this.alertas().has(peli.id!);
    const ok = activa
      ? await this.alertaS.desactivar(peli.id!, perfil.id)
      : await this.alertaS.activar(peli.id!, perfil.id);

    if (!ok) {
      this.mensajes.error('No se pudo guardar la alerta.');
      return;
    }

    this.alertas.update((actuales) => {
      const nuevas = new Set(actuales);
      activa ? nuevas.delete(peli.id!) : nuevas.add(peli.id!);
      return nuevas;
    });

    this.mensajes.exito(activa ? 'Alerta desactivada.' : `Te avisamos cuando "${peli.titulo}" salga a la venta.`);
  }
}
