// Prendas y medidas que usan "Tomar medidas" e "Historial de medidas".
// Las claves (key) son las que ya están guardadas en las medidas existentes: no cambiarlas.

export const GARMENT_TYPES = [
    {
        id: 'Vestido',
        label: 'Vestido',
        image: require('../../assets/illustrations/vestido-fiesta.png'),
        fields: [
            { key: 'busto', label: 'Busto' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'cadera', label: 'Cadera' },
            { key: 'largoTotal', label: 'Largo total' },
            { key: 'talleDelantero', label: 'Talle delantero' },
            { key: 'talleEspalda', label: 'Talle espalda' },
            { key: 'espalda', label: 'Ancho espalda' },
            { key: 'largoManga', label: 'Largo manga' },
        ],
    },
    {
        id: 'Pantalón / Falda',
        label: 'Pantalón / Falda',
        icon: 'scissors',
        fields: [
            { key: 'cintura', label: 'Cintura' },
            { key: 'cadera', label: 'Cadera' },
            { key: 'largoPantalon', label: 'Largo pantalón / falda' },
            { key: 'tiro', label: 'Tiro' },
            { key: 'muslo', label: 'Contorno muslo' },
            { key: 'bota', label: 'Ancho bota' },
        ],
    },
    {
        id: 'Blusa / Camisa',
        label: 'Blusa / Camisa',
        icon: 'shirt',
        fields: [
            { key: 'busto', label: 'Busto' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'espalda', label: 'Ancho espalda' },
            { key: 'largoTorso', label: 'Largo torso' },
            { key: 'largoManga', label: 'Largo manga' },
            { key: 'cuello', label: 'Contorno cuello' },
            { key: 'puno', label: 'Contorno puño' },
        ],
    },
    {
        id: 'Chaqueta / Saco',
        label: 'Chaqueta / Saco',
        icon: 'sparkles',
        fields: [
            { key: 'busto', label: 'Busto / torso' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'espalda', label: 'Ancho espalda' },
            { key: 'hombro', label: 'Largo hombro' },
            { key: 'largoManga', label: 'Largo manga' },
            { key: 'largoChaqueta', label: 'Largo chaqueta' },
            { key: 'sisa', label: 'Contorno sisa' },
        ],
    },
    {
        id: 'Arreglo General',
        label: 'Arreglo',
        icon: 'ruler',
        fields: [
            { key: 'largoAjuste', label: 'Largo a ajustar' },
            { key: 'anchoAjuste', label: 'Ancho a ajustar' },
            { key: 'cintura', label: 'Cintura' },
            { key: 'ruedo', label: 'Ruedo / dobladillo' },
        ],
    },
];

// Etiquetas cortas para las tarjetas del historial (caben en 3 columnas).
export const SHORT_LABELS = {
    busto: 'Busto',
    cintura: 'Cintura',
    cadera: 'Cadera',
    largoTotal: 'Largo total',
    talleDelantero: 'Talle del.',
    talleEspalda: 'Talle esp.',
    espalda: 'Espalda',
    largoManga: 'Manga',
    largoPantalon: 'Largo',
    largoFalda: 'Largo falda',
    tiro: 'Tiro',
    muslo: 'Muslo',
    bota: 'Bota',
    largoTorso: 'Torso',
    cuello: 'Cuello',
    puno: 'Puño',
    hombro: 'Hombro',
    largoChaqueta: 'Largo',
    sisa: 'Sisa',
    largoAjuste: 'Largo ajuste',
    anchoAjuste: 'Ancho ajuste',
    ruedo: 'Ruedo',
};

export const garmentFor = (id) =>
    GARMENT_TYPES.find((g) => g.id === id) || null;
