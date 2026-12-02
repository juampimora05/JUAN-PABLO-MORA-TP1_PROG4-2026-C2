import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import ICompra from '../../../interfaces/Compra';
import { ICanje, IRecompensa } from '../../../interfaces/Promociones';
import { Auth } from '../../../services/auth.service';
import { PerfilService } from '../../../services/perfil.service';
import { Icono } from '../../compartidos/icono/icono';

interface IMovimientoPuntos {
  fecha: string;
  detalle: string;
  puntos: number; // + ganados / - canjeados
}

/*
  PUNTOS (L1, L3, L4, L5)
  - Se gana 1 punto por cada peso pagado (lo calcula la base al comprar).
  - Se canjean en el paso de pago de la compra.
  - Son personales: no hay forma de pasarlos a otra cuenta (solo la base los modifica).
*/
@Component({
  imports: [DatePipe, RouterLink, Icono],
  selector: 'app-mis-puntos',
  templateUrl: './mis-puntos.html',
  styleUrl: './mis-puntos.scss',
})
export class MisPuntos implements OnInit {
  authS = inject(Auth);
  private perfilS = inject(PerfilService);

  cargando = signal(true);
  recompensas = signal<IRecompensa[]>([]);
  canjes = signal<ICanje[]>([]);
  compras = signal<ICompra[]>([]);

  puntos = computed(() => this.authS.perfil()?.puntos ?? 0);

  // Historial: lo ganado en cada compra y lo usado en cada canje, del más nuevo al más viejo
  movimientos = computed<IMovimientoPuntos[]>(() => {
    const ganados = this.compras()
      .filter((c) => c.puntos_ganados > 0)
      .map((c) => ({
        fecha: c.created_at,
        detalle: `Compra: ${c.funciones?.peliculas?.titulo ?? 'entradas'}`,
        puntos: c.puntos_ganados,
      }));

    const usados = this.canjes().map((c) => ({ fecha: c.created_at, detalle: `Canje: ${c.descripcion}`, puntos: -c.puntos }));

    // Compras canceladas: se devuelven los puntos usados y se quitan los ganados
    const revertidos = this.compras()
      .filter((c) => c.estado === 'cancelada' && c.puntos_usados - c.puntos_ganados !== 0)
      .map((c) => ({
        fecha: c.cancelada_en ?? c.created_at,
        detalle: `Cancelación: ${c.funciones?.peliculas?.titulo ?? 'entradas'}`,
        puntos: c.puntos_usados - c.puntos_ganados,
      }));

    return [...ganados, ...usados, ...revertidos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  });

  async ngOnInit() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) {
      const [recompensas, canjes, compras] = await Promise.all([
        this.perfilS.obtenerRecompensas(),
        this.perfilS.obtenerCanjes(perfil.id),
        this.perfilS.obtenerCompras(perfil.id),
      ]);
      this.recompensas.set(recompensas);
      this.canjes.set(canjes);
      this.compras.set(compras);
    }
    this.cargando.set(false);
  }

  // Porcentaje de avance hacia una recompensa (0 a 100)
  avance(r: IRecompensa) {
    return Math.min(100, Math.round((this.puntos() / r.costo_puntos) * 100));
  }
}
