import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { Auth } from '../../services/auth.service';
import { IDiaFacturacion, ReporteService } from '../../services/reporte.service';
import { PropuestaService } from '../../services/propuesta.service';
import { Icono } from '../compartidos/icono/icono';
import { SECCIONES_ADMIN } from './admin-secciones';
import { hoyTexto } from '../../utilidades/fechas';

// Página de inicio del admin: resumen del día y tarjetas con cada sección
@Component({
  imports: [RouterLink, Icono, CurrencyPipe],
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss'],
})
export class AdminComponent implements OnInit {
  authS = inject(Auth);
  private reporteS = inject(ReporteService);
  private propuestaS = inject(PropuestaService);

  // Solo las secciones que permite el rol
  secciones = computed(() => SECCIONES_ADMIN.filter((s) => this.authS.tienePermiso(s.permiso)));

  hoy = signal<IDiaFacturacion | null>(null);
  pendientes = signal(0);

  async ngOnInit() {
    await this.authS.cargarPerfil();

    if (this.authS.tienePermiso('reportes')) {
      const dias = await this.reporteS.facturacion(hoyTexto(), hoyTexto());
      this.hoy.set(dias[0] ?? null);
    }

    if (this.authS.tienePermiso('propuestas')) {
      this.pendientes.set(await this.propuestaS.contarPendientes());
    }
  }
}
