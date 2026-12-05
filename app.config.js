module.exports = {
  expo: {
    name: "Hemly",
    slug: "Hemly",
    scheme: "hemlyapp",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    ios: {
      supportsTablet: true,
      infoPlist: {
        CADisableMinimumFrameDurationOnPhone: true,
        NSLocationWhenInUseUsageDescription: "Hemly necesita acceder a tu ubicación mientras usas la app para mostrarte modistas cercanas o fijar la ubicación de tu taller.",
        NSCameraUsageDescription: "Hemly usa la cámara para fotografiar telas y analizarlas.",
        NSPhotoLibraryUsageDescription: "Hemly necesita acceder a tus fotos para analizar telas y subir imágenes."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      package: "com.hemly.app",
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION"
      ],
      blockedPermissions: [
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.FOREGROUND_SERVICE_LOCATION"
      ],
      config: {
        googleMaps: {
          apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY
        }
      }
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-web-browser",
      "expo-font",
      [
        "expo-splash-screen",
        {
          // Mismo azul y mismo tamaño que el inicio de la animación (src/components/IntroSplash.js)
          image: "./assets/splash-logo.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#041648"
        }
      ],
      [
        "expo-location",
        {
          "locationWhenInUsePermission": "Permite a Hemly acceder a tu ubicación mientras usas la aplicación para mostrar modistas y talleres cercanos.",
          "isAndroidBackgroundLocationEnabled": false,
          "isAndroidForegroundServiceEnabled": false
        }
      ]
    ]
  }
};
