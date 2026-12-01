export default interface ISala {
  id?: number;
  nombre: string;
  activa: boolean;
  // La forma de la sala es fija (ver utilidades/plantilla-sala.ts).
  // Estas columnas quedan en la base con 20 y 28 por compatibilidad.
  filas?: number;
  columnas?: number;
}
