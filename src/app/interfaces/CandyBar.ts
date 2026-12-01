export interface ICategoria {
  id?: number;
  nombre: string;
  orden: number;
}

export interface IProducto {
  id?: number;
  categoria_id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagen: string | null;
  activo: boolean;
}

export interface IComboProducto {
  producto_id: number;
  cantidad: number;
  productos?: IProducto;
}

export interface ICombo {
  id?: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  incluye_entrada: boolean;
  destacado: boolean;
  activo: boolean;
  combo_productos?: IComboProducto[];
}
