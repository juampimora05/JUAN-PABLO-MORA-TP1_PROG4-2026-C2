import { inject, Service } from "@angular/core";
import IUsuario from "../interfaces/Usuario";
import { Supabase } from "./supabase.service";

@Service()
export class Auth {

    supabaseS = inject(Supabase);

    constructor() {
        this.supabaseS.Supabase.auth.getSession().then((data) => {
            console.log(data)
        })
    }

    public async registrar(usuario: IUsuario){
        const respuesta = await this.supabaseS.Supabase.auth.signUp({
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
            
        })

        console.log(respuesta);

    }

    async loguear(usuario: IUsuario){
        const { data, error } = await this.supabaseS.Supabase.auth.signInWithPassword({
            email: usuario.email,
            password: usuario.password
        })

        console.log(data, error);

    }

    cerrarSesion(){

    }


}