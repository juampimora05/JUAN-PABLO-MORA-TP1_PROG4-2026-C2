export interface ICupon {
  id?: number;
  nombre: string;
  tipo: 'primera_compra' | 'mayores_50';
  porcentaje: number;
  activo: boolean;
}

export interface IRecompensa {
  id?: number;
  nombre: string;
  tipo: 'entrada' | 'producto';
  producto_id: number | null;
  costo_puntos: number;
  activa: boolean;
  productos?: { nombre: string } | null; // cuando se pide en el select
}

export interface ICanje {
  id: number;
  usuario_id: string;
  recompensa_id: number | null;
  descripcion: string;
  puntos: number;
  compra_id: string | null;
  created_at: string;
}

export interface IMovimientoCredito {
  id: number;
  usuario_id: string;
  monto: number; // positivo = suma, negativo = uso
  motivo: string;
  compra_id: string | null;
  created_at: string;
}
