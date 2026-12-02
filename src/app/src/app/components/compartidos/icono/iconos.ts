// Íconos dibujados con trazos SVG (viewBox 24x24).
// Cada ícono es una lista de "d" de <path>.
// Así no usamos emojis ni librerías externas.

// Ayudas para escribir círculos y rectángulos como path
function circulo(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
}

function rect(x: number, y: number, w: number, h: number, r: number): string {
  return (
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}` +
    `a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}` +
    `v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
  );
}

export const ICONOS = {
  usuario: [circulo(12, 8, 4), 'M4 21c0-4 3.6-6 8-6s8 2 8 6'],
  'usuario-mas': [circulo(9, 8, 4), 'M2 21c0-4 3-6 7-6s7 2 7 6', 'M19 8v6M16 11h6'],
  entrar: ['M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4', 'M10 17l5-5-5-5', 'M15 12H3'],
  salir: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  buscar: [circulo(11, 11, 7), 'M21 21l-4.3-4.3'],
  ajustes: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3', 'M1 14h6M9 8h6M17 16h6'],
  panel: [rect(3, 3, 7, 7, 1.5), rect(14, 3, 7, 7, 1.5), rect(3, 14, 7, 7, 1.5), rect(14, 14, 7, 7, 1.5)],
  pelicula: [rect(2, 3, 20, 18, 2), 'M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5'],
  sala: ['M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3', rect(3, 11, 18, 6, 2), 'M6 17v3M18 17v3'],
  reloj: [circulo(12, 12, 9), 'M12 7v5l3 2'],
  candy: ['M6 9l1.6 12h8.8L18 9z', 'M5 9h14', 'M7 9a2.5 2.5 0 0 1 2.5-3.5A3 3 0 0 1 15 5a2.5 2.5 0 0 1 2.5 4', 'M10 9l.5 12M14 9l-.5 12'],
  entrada: ['M3 8V6h18v2a2 2 0 0 0 0 4v0a2 2 0 0 0 0 4v2H3v-2a2 2 0 0 0 0-4a2 2 0 0 0 0-4z', 'M14 6v2M14 11v2M14 16v2'],
  grafico: ['M3 3v18h18', 'M8 17v-5M13 17V8M18 17v-9'],
  editar: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  ojo: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', circulo(12, 12, 3)],
  'ojo-tachado': [
    'M3 3l18 18',
    'M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8',
    'M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6',
    'M9.9 9.9a3 3 0 0 0 4.2 4.2',
  ],
  eliminar: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6', 'M10 11v6M14 11v6'],
  'flecha-izq': ['M19 12H5', 'M12 19l-7-7 7-7'],
  'flecha-der': ['M5 12h14', 'M12 5l7 7-7 7'],
  'chevron-izq': ['M15 18l-6-6 6-6'],
  'chevron-der': ['M9 18l6-6-6-6'],
  'chevron-abajo': ['M6 9l6 6 6-6'],
  calendario: [rect(3, 4, 18, 18, 2), 'M16 2v4M8 2v4M3 10h18'],
  check: ['M20 6L9 17l-5-5'],
  cerrar: ['M18 6L6 18M6 6l12 12'],
  info: [circulo(12, 12, 9), 'M12 16v-4M12 8h.01'],
  alerta: [circulo(12, 12, 9), 'M12 8v4M12 16h.01'],
  mas: ['M12 5v14M5 12h14'],
  escanear: ['M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2', 'M7 12h10'],
  camara: ['M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z', 'M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  teclado: ['M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z', 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10'],
  estrella: ['M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'],
  campana: ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0'],
  'campana-activa': ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0', 'M2 8c0-2.2.7-4.3 2-6M22 8a10 10 0 0 0-2-6'],
  imagen: [rect(3, 3, 18, 18, 2), circulo(8.5, 8.5, 1.5), 'M21 15l-5-5L5 21'],
  lista: ['M8 6h13M8 12h13M8 18h13', 'M3 6h.01M3 12h.01M3 18h.01'],
  descargar: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  escudo: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  cupon: ['M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z', 'M9 9l6 6', 'M9.5 14.5h.01M14.5 9.5h.01'],
};

export type NombreIcono = keyof typeof ICONOS;
