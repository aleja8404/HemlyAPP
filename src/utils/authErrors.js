// Mensajes que ve la persona cuando algo falla al entrar, registrarse o recuperar la cuenta.
// Son genéricos a propósito: nunca dicen si un correo existe ni muestran el error técnico.
// El detalle real solo se imprime en desarrollo (__DEV__).

export const MIN_PASSWORD_LENGTH = 8;

export const AuthMessages = {
    login: 'Correo o contraseña incorrectos.',
    google: 'No pudimos iniciar sesión con Google. Intenta de nuevo.',
    register: 'No pudimos crear la cuenta. Si ya tienes una, inicia sesión o recupera tu contraseña.',
    recoverySent: 'Si el correo está registrado en Hemly, te enviamos un código de 6 dígitos. Revisa también la carpeta de spam.',
    recoveryCode: 'El código no es válido o ya venció. Pide uno nuevo.',
    passwordUpdate: 'No pudimos cambiar la contraseña. Pide un código nuevo e intenta otra vez.',
    samePassword: 'Usa una contraseña distinta a la anterior.',
    weakPassword: `Esa contraseña no es segura. Usa al menos ${MIN_PASSWORD_LENGTH} caracteres y evita contraseñas comunes.`,
    rateLimit: 'Hiciste demasiados intentos. Espera unos minutos e intenta de nuevo.',
    network: 'No pudimos conectarnos. Revisa tu internet e intenta de nuevo.',
    sessionExpired: 'Tu sesión venció. Inicia sesión de nuevo.',
    generic: 'Algo salió mal. Intenta de nuevo.',
};

const textOf = (error) => String(error?.message || '').toLowerCase();

export const isRateLimitError = (error) => {
    if (!error) return false;
    const code = error.code || '';
    const msg = textOf(error);
    return (
        error.status === 429 ||
        code.startsWith('over_') ||
        msg.includes('rate limit') ||
        msg.includes('security purposes')
    );
};

export const isNetworkError = (error) => {
    if (!error) return false;
    const msg = textOf(error);
    return (
        error.name === 'AuthRetryableFetchError' ||
        msg.includes('network') ||
        msg.includes('failed to fetch')
    );
};

/**
 * Convierte cualquier error en un mensaje seguro para mostrar.
 * `fallback` es el mensaje del caso (p. ej. AuthMessages.login).
 */
export const toPublicAuthError = (error, fallback = AuthMessages.generic) => {
    if (__DEV__ && error) {
        console.warn('[Auth]', error.status, error.code, error.message);
    }
    if (!error) return fallback;
    if (isRateLimitError(error)) return AuthMessages.rateLimit;
    if (isNetworkError(error)) return AuthMessages.network;

    const code = error.code || '';
    const msg = textOf(error);
    if (code === 'weak_password' || msg.includes('weak') || msg.includes('pwned')) {
        return AuthMessages.weakPassword;
    }
    if (code === 'same_password') return AuthMessages.samePassword;
    return fallback;
};

/** Registro solo en desarrollo; en producción no se imprimen correos ni tokens. */
export const devLog = (...args) => {
    if (__DEV__) console.log(...args);
};
