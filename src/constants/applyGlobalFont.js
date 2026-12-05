import { Text, TextInput, StyleSheet, Platform } from 'react-native';

// En web, si un archivo de fuente no carga, el navegador cae a serif: se añade respaldo sans.
const WEB_FALLBACK = Platform.OS === 'web' ? ', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' : '';

// Aplica Inter a todos los <Text> y <TextInput> que no definan su propia fontFamily.
// Con fuentes personalizadas cada grosor es un archivo distinto, así que el fontWeight
// del estilo se traduce a la familia del peso correcto (Inter_700Bold, etc.).
// Los íconos de fuente (logos de WhatsApp/Google) traen su fontFamily y no se tocan.
// OJO: solo surte efecto donde Text es un forwardRef con .render (react-native-web).
// En nativo (RN 0.81) Text es un componente de función y el parche no aplica:
// ahí cada pantalla usa Fonts/Type de constants/Theme.js.

const FAMILY_BY_WEIGHT = {
    '100': 'Inter_400Regular',
    '200': 'Inter_400Regular',
    '300': 'Inter_400Regular',
    '400': 'Inter_400Regular',
    normal: 'Inter_400Regular',
    '500': 'Inter_500Medium',
    '600': 'Inter_600SemiBold',
    '700': 'Inter_700Bold',
    bold: 'Inter_700Bold',
    '800': 'Inter_800ExtraBold',
    '900': 'Inter_800ExtraBold',
};

function withInter(style) {
    const flat = StyleSheet.flatten(style) || {};
    if (flat.fontFamily) return style;
    const family = FAMILY_BY_WEIGHT[String(flat.fontWeight ?? '400')] || 'Inter_400Regular';
    return [style, { fontFamily: family + WEB_FALLBACK, fontWeight: 'normal' }];
}

function patch(Component) {
    if (!Component || Component.__hemlyFont || typeof Component.render !== 'function') return;
    const original = Component.render;
    Component.render = function render(props, ref) {
        return original.call(this, { ...props, style: withInter(props.style) }, ref);
    };
    Component.__hemlyFont = true;
}

patch(Text);
patch(TextInput);
