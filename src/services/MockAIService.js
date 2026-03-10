export const MockAIService = {
    analyzeFabric: async (imageUri) => {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Randomize results for demo purposes
        const fabrics = [
            { type: 'Algodón', composition: '100% Algodón', texture: 'Suave, transpirable', uses: 'Camisetas, Vestidos de verano', care: 'Lavado a máquina, agua fría' },
            { type: 'Seda', composition: '100% Seda Natural', texture: 'Brillante, delicada', uses: 'Vestidos de noche, Pañuelos', care: 'Lavado en seco' },
            { type: 'Lino', composition: '100% Lino', texture: 'Fresco, textura irregular', uses: 'Pantalones, Camisas de verano', care: 'Planchado a alta temperatura' },
            { type: 'Poliéster', composition: '100% Poliéster', texture: 'Resistente, suave', uses: 'Deportiva, Ropa casual', care: 'Lavado fácil, secado rápido' },
            { type: 'Denim', composition: '98% Algodón, 2% Elastano', texture: 'Rígida, duradera', uses: 'Jeans, Chaquetas', care: 'Lavado del revés' },
        ];

        const random = fabrics[Math.floor(Math.random() * fabrics.length)];

        return {
            ...random,
            confidence: (Math.random() * (0.99 - 0.85) + 0.85).toFixed(2), // Random confidence between 85% and 99%
            analyzedAt: new Date().toISOString(),
        };
    }
};
