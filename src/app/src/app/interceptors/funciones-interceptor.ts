import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, from, switchMap, throwError } from 'rxjs';

import { Supabase } from '../services/supabase.service';
import { Cargando } from '../services/cargando.service';
import { Mensajes } from '../services/mensajes.service';
import { environment } from '../../environments/environment';

export const funcionesInterceptor: HttpInterceptorFn = (req, next) => {
  const urlFunciones = `${environment.SUPABASE_URL}/functions/v1/`;

  // Las demás peticiones pasan sin tocarse
  if (!req.url.startsWith(urlFunciones)) {
    return next(req);
  }

  const supabaseS = inject(Supabase);
  const cargando = inject(Cargando);
  const mensajes = inject(Mensajes);

  cargando.empezar();

  // getSession() es una promesa: la pasamos a Observable para seguir con pipe()
  return from(supabaseS.Supabase.auth.getSession()).pipe(
    switchMap(({ data }) => {
      const token = data.session?.access_token;

      const reqModificada = req.clone({
        setHeaders: {
          apikey: environment.SUPABASE_KEY,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      return next(reqModificada);
    }),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0) mensajes.error('Sin conexión con el servidor. Revisá tu internet.');
      else if (error.status === 401) mensajes.error('Tu sesión venció. Volvé a iniciar sesión.');
      else mensajes.error('El servidor no pudo completar la acción.');
      return throwError(() => error);
    }),
    finalize(() => cargando.terminar()),
  );
};
