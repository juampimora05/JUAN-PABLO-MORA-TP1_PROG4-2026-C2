import { Component, inject, OnInit, signal } from '@angular/core';

import { ICategoria, ICombo, IProducto } from '../../../interfaces/CandyBar';
import { CandyService } from '../../../services/candy.service';
import { CombosCandy } from './combos-candy/combos-candy';
import { ProductosCandy } from './productos-candy/productos-candy';
import { CategoriasCandy } from './categorias-candy/categorias-candy';

type Pestania = 'combos' | 'productos' | 'categorias';

/*
  CANDY BAR (admin)
  El contenedor carga todo y se lo pasa a cada pestaña con input().
  Cuando una pestaña guarda algo, avisa con output() y se recarga todo.
*/
@Component({
  imports: [CombosCandy, ProductosCandy, CategoriasCandy],
  selector: 'app-candybar',
  styleUrl: './candybar.scss',
  templateUrl: './candybar.html',
})
export class Candybar implements OnInit {
  private candyS = inject(CandyService);

  pestania = signal<Pestania>('combos');
  categorias = signal<ICategoria[]>([]);
  productos = signal<IProducto[]>([]);
  combos = signal<ICombo[]>([]);

  readonly pestanias: { id: Pestania; nombre: string }[] = [
    { id: 'combos', nombre: 'Combos' },
    { id: 'productos', nombre: 'Productos' },
    { id: 'categorias', nombre: 'Categorías' },
  ];

  ngOnInit() {
    this.recargar();
  }

  async recargar() {
    const [categorias, productos, combos] = await Promise.all([
      this.candyS.obtenerCategorias(),
      this.candyS.obtenerProductos(),
      this.candyS.obtenerCombos(),
    ]);
    this.categorias.set(categorias);
    this.productos.set(productos);
    this.combos.set(combos);
  }

  cantidad(id: Pestania) {
    return id === 'combos' ? this.combos().length : id === 'productos' ? this.productos().length : this.categorias().length;
  }
}
