export default interface IPelicula {
  id?: number;
  titulo: string;
  sinopsis: string;
  imagen: string;
  genero: string[];
  duracion: number;
  activa: boolean;
}