import { inject, Service, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '@supabase/supabase-js';

import IUsuario from '../interfaces/Usuario';
import { Supabase } from './supabase.service';

@Service()
export class Auth {

  supabaseS = inject(Supabase);
  router = inject(Router);

  public usuarioActual: WritableSignal<User | null> =
    signal<User | null>(null);


  constructor() {

    // Comprobar si ya existe una sesión cuando inicia la aplicación
    this.supabaseS.Supabase.auth.getSession().then((respuesta) => {

      const usuario = respuesta.data.session?.user || null;

      this.usuarioActual.set(usuario);

    });


    // Escuchar cambios en la autenticación
    this.supabaseS.Supabase.auth.onAuthStateChange((event, session) => {

      if (session?.user) {

        this.usuarioActual.set(session.user);

      } else {

        this.usuarioActual.set(null);

      }

    });

  }


  public async registrar(usuario: IUsuario) {

    // 1. Crear usuario en Authentication
    const { data, error } =
      await this.supabaseS.Supabase.auth.signUp({

        email: usuario.email,
        password: usuario.password,

        options: {
          data: {
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            cumpleanos: usuario.cumpleanos,
            vacaciones: usuario.vacaciones,
            tipo_sangre: usuario.tipo_sangre,
            color_ojos: usuario.color_ojos
          }
        }

      });


    // 2. Verificar si hubo error en el registro
    if (error) {
      console.log('Error al registrar usuario:', error.message);
      return;
    }


    // 3. Si el usuario se creó correctamente
    if (data.user) {

      // Guardar sus datos en nuestra tabla usuarios
      const { error: errorUsuario } =
        await this.supabaseS.Supabase
          .from('usuarios')
          .insert({

            id: data.user.id,

            nombre: usuario.nombre,
            apellido: usuario.apellido,
            email: usuario.email,
            cumpleanos: usuario.cumpleanos,
            vacaciones: usuario.vacaciones,
            tipo_sangre: usuario.tipo_sangre,
            color_ojos: usuario.color_ojos

          });


      // 4. Verificar si hubo error al guardar en usuarios
      if (errorUsuario) {

        console.log(
          'Error al guardar en tabla usuarios:',
          errorUsuario.message
        );

        return;
      }


      // 5. Guardamos el usuario que inició sesión
      this.usuarioActual.set(data.user);


      console.log('Usuario registrado correctamente');
      console.log('Usuario actual:', this.usuarioActual());


      // 6. Ir al home
      this.router.navigateByUrl('/home');

    }

  }


  async loguear(usuario: IUsuario) {

    const { data, error } =
      await this.supabaseS.Supabase.auth.signInWithPassword({

        email: usuario.email,

        password: usuario.password

      });


    if (error) {

      console.log('Error al iniciar sesión:', error.message);

      return;

    }


    console.log('Login correcto:', data);

    this.usuarioActual.set(data.user);

    this.router.navigateByUrl('/home');

  }


  async cerrarSesion() {

    const { error } =
      await this.supabaseS.Supabase.auth.signOut();


    if (error) {

      console.log('Error al cerrar sesión:', error.message);

      return;

    }


    this.usuarioActual.set(null);

    this.router.navigateByUrl('/auth/login');

  }

}