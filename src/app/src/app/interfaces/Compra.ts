import IFuncion from './Funcion';

export type TipoButaca = 'normal' | 'vip' | 'accesible';

export interface ICompraButaca {
  id?: number;
  compra_id?: string;
  funcion_id: number;
  fila: string; // 'A' a 'T'
  numero: number; // 1 a 28
  tipo: TipoButaca;
  precio: number;
}

export interface ICompraProducto {
  id?: number;
  compra_id?: string;
  producto_id: number | null;
  combo_id: number | null;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  canjeado_con_puntos: boolean;
}

export default interface ICompra {
  id: string; // uuid: va dentro del QR
  codigo: string; // código corto para ingresar a mano
  usuario_id: string | null; // null = compra anónima
  funcion_id: number;
  nombre_comprador: string;
  email_comprador: string;
  subtotal: number;
  descuento: number;
  cupon_id: number | null;
  credito_usado: number;
  puntos_usados: number;
  total: number;
  puntos_ganados: number;
  requiere_adulto: boolean;
  tiene_candy: boolean;
  estado: 'pagada' | 'cancelada';
  entrada_validada_en: string | null;
  candy_entregado_en: string | null;
  cancelada_en: string | null;
  cancelada_por: 'cliente' | 'cine' | null;
  credito_devuelto: number;
  created_at: string;
  // Relaciones (cuando se piden en el select)
  funciones?: IFuncion;
  compra_butacas?: ICompraButaca[];
  compra_productos?: ICompraProducto[];
}
