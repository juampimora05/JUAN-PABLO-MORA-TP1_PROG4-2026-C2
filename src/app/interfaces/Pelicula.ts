export default interface IPelicula {
    id: number;
    titulo: string;
    imagen: string;
    generos: string[];
    duracion: number;
    esTopVentas?: boolean;
}