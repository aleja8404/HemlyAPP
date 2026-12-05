import { Platform } from 'react-native';
import { Colors } from './Colors';

// Sistema de diseño "Hemly Minimal" (aprobado en Stitch el 30/11/2026):
// mucho blanco, esquinas muy redondeadas, Inter, íconos Lucide outline,
// jerarquía con un solo color de acento (fucsia) sobre el azul marino de marca.

// Inter se carga por peso (cada peso es un archivo). En React Native no se combina
// fontFamily personalizada con fontWeight: se usa la familia del peso exacto.
// En web se añade un respaldo sans-serif por si el archivo de la fuente no carga.
const fb = Platform.OS === 'web' ? ', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' : '';
export const Fonts = {
    regular: { fontFamily: 'Inter_400Regular' + fb },
    medium: { fontFamily: 'Inter_500Medium' + fb },
    semibold: { fontFamily: 'Inter_600SemiBold' + fb },
    bold: { fontFamily: 'Inter_700Bold' + fb },
    extrabold: { fontFamily: 'Inter_800ExtraBold' + fb },
};

export const Radius = {
    input: 18,
    tile: 24,
    card: 28,
    image: 32,
    pill: 999,
};

export const Space = {
    screen: 24, // margen lateral de todas las pantallas
    section: 32, // separación entre secciones
};

// Única sombra del sistema: muy suave y teñida de azul marino.
export const Shadow = {
    soft: Platform.select({
        web: { boxShadow: '0px 8px 24px rgba(14, 26, 79, 0.06)' },
        default: {
            shadowColor: Colors.primary,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.06,
            shadowRadius: 24,
            elevation: 3,
        },
    }),
    float: Platform.select({
        web: { boxShadow: '0px 10px 30px rgba(14, 26, 79, 0.10)' },
        default: {
            shadowColor: Colors.primary,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.1,
            shadowRadius: 30,
            elevation: 8,
        },
    }),
};

// Estilos de texto listos para usar.
export const Type = {
    display: { ...Fonts.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.9, color: Colors.primary },
    headline: { ...Fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: Colors.primary },
    section: { ...Fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: Colors.primary },
    title: { ...Fonts.semibold, fontSize: 16, lineHeight: 22, color: Colors.text },
    body: { ...Fonts.regular, fontSize: 16, lineHeight: 24, color: Colors.text },
    bodySm: { ...Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.textSecondary },
    label: { ...Fonts.semibold, fontSize: 13, lineHeight: 18, color: Colors.text },
    caption: { ...Fonts.medium, fontSize: 12, lineHeight: 16, color: Colors.textMuted },
};
