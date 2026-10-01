import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import IPelicula from '../interfaces/Pelicula';

@Service()
export class PeliculaService {

  supabaseS = inject(Supabase);


  // OBTENER TODAS LAS PELÍCULAS
  async obtenerPeliculas() {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .select('*')
        .order('id', { ascending: true });


    if (error) {
      console.log('Error al obtener películas:', error.message);
      return [];
    }


    return data as IPelicula[];
  }


  // AGREGAR UNA PELÍCULA
  async agregarPelicula(pelicula: IPelicula) {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .insert({
          titulo: pelicula.titulo,
          sinopsis: pelicula.sinopsis,
          imagen: pelicula.imagen,
          genero: pelicula.genero,
          duracion: pelicula.duracion,
          activa: pelicula.activa
        })
        .select();


    if (error) {
      console.log('Error al agregar película:', error.message);
      return null;
    }


    console.log('Película agregada correctamente:', data);

    return data;
  }


  // EDITAR UNA PELÍCULA
  async editarPelicula(pelicula: IPelicula) {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .update({
          titulo: pelicula.titulo,
          sinopsis: pelicula.sinopsis,
          imagen: pelicula.imagen,
          genero: pelicula.genero,
          duracion: pelicula.duracion,
          activa: pelicula.activa
        })
        .eq('id', pelicula.id)
        .select();


    if (error) {
      console.log('Error al editar película:', error.message);
      return null;
    }


    console.log('Película editada correctamente:', data);

    return data;
  }


  // CAMBIAR ESTADO
  async cambiarEstado(pelicula: IPelicula) {

    const nuevoEstado = !pelicula.activa;


    const { error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .update({
          activa: nuevoEstado
        })
        .eq('id', pelicula.id);


    if (error) {
      console.log('Error al cambiar estado:', error.message);
      return false;
    }


    return true;
  }


  // ELIMINAR PELÍCULA
  async eliminarPelicula(id: number) {

    const { error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .delete()
        .eq('id', id);


    if (error) {
      console.log('Error al eliminar película:', error.message);
      return false;
    }


    return true;
  }

}