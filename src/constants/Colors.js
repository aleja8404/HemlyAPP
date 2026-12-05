// Paleta de Hemly: sale del logo (azul marino + fucsia), tono "taller elegante".
// Todos los valores son hex de 6 dígitos y opacos, para que `Colors.x + '20'` siga funcionando.
export const Colors = {
  // Marca
  brandNavy: '#041648',    // Azul exacto del fondo del logo (pantalla de inicio)
  primary: '#0E1A4F',      // Azul marino del logo: títulos, navegación, botones principales
  primarySoft: '#ECEEF5',  // Fondo suave de marca (chips, íconos, tarjetas seleccionadas)
  primaryMuted: '#C9CEE2', // Bordes y estados deshabilitados de marca
  accent: '#D6125C',       // Fucsia del logo: acentos y llamadas a la acción destacadas
  accentSoft: '#FCE8EF',
  secondary: '#D6125C',    // Alias histórico; antes era turquesa

  // Superficies (diseño minimal: predomina el blanco)
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F7F6F3', // Marfil cálido: campos, mosaicos y secciones agrupadas
  border: '#E5E2DB',
  hairline: '#EFEDE8',     // Separadores finos de listas

  // Texto (todos ≥ 4.5:1 sobre blanco y sobre el fondo)
  text: '#151B36',
  textSecondary: '#555B73',
  textMuted: '#6F748B',
  onPrimary: '#FFFFFF',

  // Estados
  success: '#1E7A4C',
  successSoft: '#E5F3EB',
  error: '#C0262D',
  errorSoft: '#FCEBEC',
  warning: '#A85F00',
  warningSoft: '#FFF3DF',
  info: '#2457A6',
  infoSoft: '#E8EFFA',

  overlay: 'rgba(14, 26, 79, 0.55)',

  // Cabeceras: degradado del azul del logo a un violeta profundo
  heroStart: '#041648',
  heroEnd: '#2B1873',
  onHeroMuted: '#C9CCE6', // texto secundario sobre la cabecera (≥ 4.5:1)
};

// Color estable por nombre para avatares, solo con los colores de la marca (marino o fucsia).
export const tintFor = (name = '') => {
  const tones = [
    [Colors.primary, Colors.primarySoft],
    [Colors.accent, Colors.accentSoft],
  ];
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [solid, soft] = tones[h % tones.length];
  return { solid, soft };
};
