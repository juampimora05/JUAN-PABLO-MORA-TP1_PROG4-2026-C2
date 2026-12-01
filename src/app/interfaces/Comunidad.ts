// Reseñas, propuestas, lista de espera, alertas y log

export interface IResena {
  id?: number;
  pelicula_id: number;
  usuario_id: string;
  estrellas: number; // 1 a 5
  comentario: string | null;
  created_at?: string;
  usuarios?: { nombre: string; apellido: string };
}

export interface IPropuesta {
  id?: number;
  usuario_id: string;
  titulo: string;
  descripcion: string;
  motivo: string;
  estado: 'pendiente' | 'aceptada' | 'rechazada';
  created_at?: string;
}

export interface IListaEspera {
  id?: number;
  funcion_id: number;
  usuario_id: string;
  estado: 'esperando' | 'notificado' | 'vencido' | 'compro' | 'salio';
  notificado_en: string | null;
  vence_en: string | null;
  created_at?: string;
}

export interface IAlertaEstreno {
  pelicula_id: number;
  usuario_id: string;
  notificado: boolean;
}

export interface ILogActividad {
  id: number;
  usuario_id: string | null;
  accion: string;
  detalle: string | null;
  created_at: string;
  usuarios?: { nombre: string; apellido: string } | null;
}
