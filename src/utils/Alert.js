import { Alert as NativeAlert, Platform } from 'react-native';

// En react-native-web, Alert.alert no muestra nada y nunca llama a los botones.
// Este reemplazo usa los diálogos del navegador en web y el Alert nativo en iOS/Android.
const webAlert = (title, message, buttons) => {
    const text = [title, message].filter(Boolean).join('\n\n');

    if (!buttons || buttons.length === 0) {
        window.alert(text);
        return;
    }

    if (buttons.length === 1) {
        window.alert(text);
        buttons[0].onPress?.();
        return;
    }

    // Con varios botones: "Aceptar" ejecuta la acción principal (el último botón
    // que no sea de cancelar), "Cancelar" ejecuta el botón de cancelar.
    const cancel = buttons.find((b) => b.style === 'cancel');
    const actions = buttons.filter((b) => b !== cancel);
    const primary = actions[actions.length - 1];

    if (window.confirm(text)) {
        primary?.onPress?.();
    } else {
        cancel?.onPress?.();
    }
};

export const Alert = {
    alert: (title, message, buttons, options) => {
        if (Platform.OS === 'web') {
            webAlert(title, message, buttons);
        } else {
            NativeAlert.alert(title, message, buttons, options);
        }
    },
};

export default Alert;
