// =====================================================================
// EDGE FUNCTION "notificar" (basada en la de la clase 10)
//
// Manda una notificación push a todos los dispositivos de UN usuario.
// Se llama de dos formas:
//
//  1. Database Webhook (automático): cada vez que la base inserta una fila
//     en "notificaciones", Supabase llama a esta función con esa fila.
//     Viene con el header "x-webhook-secret" (lo configuramos nosotros).
//
//  2. Desde la app (botón "Probar aviso" del perfil): Angular la llama con
//     HttpClient; el interceptor le agrega el token del usuario logueado.
//     En ese caso se manda un aviso de prueba al mismo usuario.
//
// Secrets que hay que cargar en Supabase (Edge Functions > Secrets):
//   VAPID_PUBLIC, VAPID_SECRET, VAPID_MAIL, WEBHOOK_SECRET
// SUPABASE_URL y la clave secreta ya vienen cargados por Supabase.
// Al crearla, desactivar "Verify JWT": el webhook no manda un token de usuario
// (por eso usa WEBHOOK_SECRET) y la llamada de la app se valida acá con getUser().
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC')!;
const VAPID_SECRET = Deno.env.get('VAPID_SECRET')!;
const VAPID_MAIL = 'mailto:' + Deno.env.get('VAPID_MAIL');
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET');

webpush.setVapidDetails(VAPID_MAIL, VAPID_PUBLIC, VAPID_SECRET);

// Cliente con la clave secreta: puede leer las suscripciones de cualquier usuario.
// Los proyectos nuevos traen SUPABASE_SECRET_KEYS; los viejos, SUPABASE_SERVICE_ROLE_KEY.
const claveSecreta = Deno.env.get('SUPABASE_SECRET_KEYS')
  ? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default']
  : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, claveSecreta);

// El navegador llama desde otro dominio (Vercel): hay que responder CORS
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function responder(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

interface IAviso {
  titulo: string;
  mensaje: string;
  enlace: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const cuerpo = await req.json().catch(() => ({}));
  let usuarioId: string;
  let aviso: IAviso;

  if (req.headers.get('x-webhook-secret')) {
    // ---------- 1. Llamada del Database Webhook ----------
    if (req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
      return responder({ error: 'Webhook no autorizado' }, 401);
    }
    const fila = cuerpo.record;
    if (!fila?.usuario_id) return responder({ error: 'Falta la fila' }, 400);

    usuarioId = fila.usuario_id;
    aviso = { titulo: fila.titulo, mensaje: fila.mensaje, enlace: fila.enlace };
  } else {
    // ---------- 2. Llamada desde la app (aviso de prueba) ----------
    const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return responder({ error: 'Sesión inválida' }, 401);

    usuarioId = data.user.id;
    aviso = {
      titulo: 'Avisos activados',
      mensaje: 'Así te vamos a avisar de cancelaciones, turnos de la lista de espera y estrenos.',
      enlace: '/perfil',
    };
  }

  // Suscripciones (dispositivos) del usuario
  const { data: suscripciones, error } = await supabase
    .from('suscripciones_push')
    .select('*')
    .eq('usuario_id', usuarioId);

  if (error) return responder({ error: error.message }, 500);

  // Formato que entiende el service worker de Angular (ngsw):
  // "onActionClick" abre la app en el enlace aunque esté cerrada.
  const payload = JSON.stringify({
    notification: {
      title: aviso.titulo,
      body: aviso.mensaje,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-96x96.png',
      vibrate: [100, 50, 100],
      data: {
        url: aviso.enlace ?? '/',
        onActionClick: {
          default: { operation: 'navigateLastFocusedOrOpen', url: aviso.enlace ?? '/' },
        },
      },
    },
  });

  let enviadas = 0;
  for (const sus of suscripciones ?? []) {
    try {
      await webpush.sendNotification({ endpoint: sus.endpoint, keys: { auth: sus.auth, p256dh: sus.p256dh } }, payload);
      enviadas++;
    } catch (e) {
      // 404 / 410: el navegador dio de baja la suscripción -> se borra
      const codigo = (e as { statusCode?: number }).statusCode;
      if (codigo === 404 || codigo === 410) {
        await supabase.from('suscripciones_push').delete().eq('id', sus.id);
      } else {
        console.error('Error al enviar push:', e);
      }
    }
  }

  return responder({ enviadas, dispositivos: suscripciones?.length ?? 0 });
});
