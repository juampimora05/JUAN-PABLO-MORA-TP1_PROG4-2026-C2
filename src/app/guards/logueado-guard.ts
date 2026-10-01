import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

import { Supabase } from '../services/supabase.service';

export const logueadoGuard: CanActivateFn = async (route, state) => {

  const supabaseS = inject(Supabase);
  const router = inject(Router);

  const { data } = await supabaseS.Supabase.auth.getSession();

  if (data.session) {
    return true;
  }

  return router.createUrlTree(['/auth/login']);
};