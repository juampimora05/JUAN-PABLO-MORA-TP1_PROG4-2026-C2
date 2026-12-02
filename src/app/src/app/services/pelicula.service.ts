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
      console.log(
        'Error al obtener películas:',
        error.message
      );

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
          activa: pelicula.activa,
          clasificacion: pelicula.clasificacion,
          fecha_estreno: pelicula.fecha_estreno,
          preventa_activa: pelicula.preventa_activa,
          precio_preventa: pelicula.precio_preventa
        })
        .select();


    if (error) {
      console.log(
        'Error al agregar película:',
        error.message
      );

      return null;
    }


    console.log(
      'Película agregada correctamente:',
      data
    );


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
          activa: pelicula.activa,
          clasificacion: pelicula.clasificacion,
          fecha_estreno: pelicula.fecha_estreno,
          preventa_activa: pelicula.preventa_activa,
          precio_preventa: pelicula.precio_preventa
        })
        .eq('id', pelicula.id)
        .select();


    if (error) {
      console.log(
        'Error al editar película:',
        error.message
      );

      return null;
    }


    console.log(
      'Película editada correctamente:',
      data
    );


    return data;
  }


  // CAMBIAR ESTADO DE LA PELÍCULA
  async cambiarEstado(pelicula: IPelicula) {

    const nuevoEstado =
      !pelicula.activa;


    const { error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .update({
          activa: nuevoEstado
        })
        .eq('id', pelicula.id);


    if (error) {
      console.log(
        'Error al cambiar estado:',
        error.message
      );

      return false;
    }


    return true;
  }


  // ELIMINAR UNA PELÍCULA
  async eliminarPelicula(id: number) {

    const { error } =
      await this.supabaseS.Supabase
        .from('peliculas')
        .delete()
        .eq('id', id);


    if (error) {
      console.log(
        'Error al eliminar película:',
        error.message
      );

      return false;
    }


    console.log(
      'Película eliminada correctamente'
    );


    return true;
  }


  // SUBIR IMAGEN A STORAGE
  async subirImagen(archivo: File) {

    const nombreArchivo =
      Date.now() + '-' + archivo.name;


    const { error } =
      await this.supabaseS.Supabase.storage
        .from('peliculas')
        .upload(nombreArchivo, archivo);


    if (error) {

      console.log(
        'Error al subir imagen:',
        error.message
      );

      return null;
    }


    const { data } =
      this.supabaseS.Supabase.storage
        .from('peliculas')
        .getPublicUrl(nombreArchivo);


    console.log(
      'Imagen subida correctamente:',
      data.publicUrl
    );


    return data.publicUrl;
  }


  // ELIMINAR IMAGEN DE STORAGE
  async eliminarImagen(urlImagen: string) {

    if (!urlImagen) {
      return false;
    }


    const textoBuscar =
      '/storage/v1/object/public/peliculas/';


    const posicion =
      urlImagen.indexOf(textoBuscar);


    if (posicion === -1) {

      console.log(
        'No se pudo obtener el path de la imagen'
      );

      return false;
    }


    let pathImagen =
      urlImagen.substring(
        posicion + textoBuscar.length
      );


    // Por si la URL contiene caracteres codificados
    pathImagen =
      decodeURIComponent(pathImagen);


    console.log(
      'Path que se intentará eliminar:',
      pathImagen
    );

    // COMPROBAR SESIÓN
    const { data: sesion } =
      await this.supabaseS.Supabase.auth.getSession();


    console.log(
      'Usuario autenticado:',
      sesion.session?.user?.email
    );

    console.log(
      'Rol:',
      sesion.session?.user?.role
    );



    const { data, error } =
      await this.supabaseS.Supabase.storage
        .from('peliculas')
        .remove([pathImagen]);


    console.log(
      'Respuesta DELETE Storage:',
      data,
      error
    );


    if (error) {

      console.log(
        'Error al eliminar imagen:',
        error.message
      );

      return false;
    }


    if (!data || data.length === 0) {

      console.log(
        'Supabase no encontró la imagen en Storage'
      );

      return false;
    }


    console.log(
      'Imagen eliminada correctamente:',
      pathImagen
    );


    return true;
  }

  // =====================================
  // CARTELERA PÚBLICA: solo películas activas
  // =====================================
  async obtenerActivas() {
    const { data, error } = await this.supabaseS.Supabase
      .from('peliculas')
      .select('*')
      .eq('activa', true)
      .order('titulo', { ascending: true });

    if (error) {
      console.log('Error al obtener cartelera:', error.message);
      return [];
    }

    return data as IPelicula[];
  }

  async obtenerPorId(id: number) {
    const { data, error } = await this.supabaseS.Supabase
      .from('peliculas')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.log('Error al obtener película:', error.message);
      return null;
    }

    return data as IPelicula;
  }

  // Ids de las películas ordenados de más a menos entradas vendidas
  async obtenerMasVendidas(cantidad: number): Promise<number[]> {
    const { data, error } = await this.supabaseS.Supabase
      .from('peliculas_ventas')
      .select('*')
      .order('entradas', { ascending: false })
      .limit(cantidad);

    if (error) {
      console.log('Error al obtener más vendidas:', error.message);
      return [];
    }

    return (data as { pelicula_id: number }[]).map((v) => v.pelicula_id);
  }

}
