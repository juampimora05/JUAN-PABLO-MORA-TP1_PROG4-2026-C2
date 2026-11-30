import { inject, Service } from '@angular/core';
import { Supabase } from './supabase.service';
import ISala from '../interfaces/Sala';


@Service()
export class SalaService {

  supabaseS = inject(Supabase);


  // OBTENER TODAS LAS SALAS
  async obtenerSalas() {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('salas')
        .select('*')
        .order('id', { ascending: true });


    if (error) {

      console.log(
        'Error al obtener salas:',
        error.message
      );

      return [];
    }


    return data as ISala[];
  }


  // AGREGAR SALA
  async agregarSala(sala: ISala) {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('salas')
        .insert({
          nombre: sala.nombre,
          filas: sala.filas,
          columnas: sala.columnas,
          activa: sala.activa
        })
        .select();


    if (error) {

      console.log(
        'Error al agregar sala:',
        error.message
      );

      return null;
    }


    console.log(
      'Sala agregada correctamente:',
      data
    );


    return data;
  }


  // EDITAR SALA
  async editarSala(sala: ISala) {

    const { data, error } =
      await this.supabaseS.Supabase
        .from('salas')
        .update({
          nombre: sala.nombre,
          filas: sala.filas,
          columnas: sala.columnas,
          activa: sala.activa
        })
        .eq('id', sala.id)
        .select();


    if (error) {

      console.log(
        'Error al editar sala:',
        error.message
      );

      return null;
    }


    console.log(
      'Sala editada correctamente:',
      data
    );


    return data;
  }


  // ACTIVAR / DESACTIVAR SALA
  async cambiarEstado(sala: ISala) {

    const nuevoEstado =
      !sala.activa;


    const { error } =
      await this.supabaseS.Supabase
        .from('salas')
        .update({
          activa: nuevoEstado
        })
        .eq('id', sala.id);


    if (error) {

      console.log(
        'Error al cambiar estado de la sala:',
        error.message
      );

      return false;
    }


    return true;
  }


  // ELIMINAR SALA
  async eliminarSala(id: number) {

    const { error } =
      await this.supabaseS.Supabase
        .from('salas')
        .delete()
        .eq('id', id);


    if (error) {

      console.log(
        'Error al eliminar sala:',
        error.message
      );

      return false;
    }


    console.log(
      'Sala eliminada correctamente'
    );


    return true;
  }

}