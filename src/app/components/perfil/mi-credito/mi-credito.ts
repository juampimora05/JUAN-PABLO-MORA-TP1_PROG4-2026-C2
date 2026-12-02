import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';

import { IMovimientoCredito } from '../../../interfaces/Promociones';
import { Auth } from '../../../services/auth.service';
import { PerfilService } from '../../../services/perfil.service';

/*
  CRÉDITO (K2)
  El crédito se genera cuando se cancela una entrada o una función
  y se usa como medio de pago en la próxima compra.
*/
@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-mi-credito',
  templateUrl: './mi-credito.html',
  styleUrl: './mi-credito.scss',
})
export class MiCredito implements OnInit {
  authS = inject(Auth);
  private perfilS = inject(PerfilService);

  cargando = signal(true);
  movimientos = signal<IMovimientoCredito[]>([]);

  async ngOnInit() {
    const perfil = await this.authS.cargarPerfil();
    if (perfil) this.movimientos.set(await this.perfilS.obtenerMovimientosCredito(perfil.id));
    this.cargando.set(false);
  }
}
