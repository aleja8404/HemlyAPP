module.exports = {
  expo: {
    name: "Hemly",
    slug: "Hemly",
    scheme: "hemlyapp",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "Hemly necesita acceder a tu ubicación mientras usas la app para mostrarte modistas cercanas o fijar la ubicación de tu taller.",
        NSLocationAlwaysAndWhenInUseUsageDescription: "Hemly necesita acceder a tu ubicación para geolocalizar tu taller o mostrarte las modistas cercanas en el mapa.",
        NSLocationAlwaysUsageDescription: "Hemly necesita acceder a tu ubicación en todo momento para mantener actualizado el mapa de modistas cercanas."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      package: "com.anonymous.Hemly",
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION",
        "FOREGROUND_SERVICE",
        "FOREGROUND_SERVICE_LOCATION"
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
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "Permite a Hemly acceder a tu ubicación siempre para geolocalizar talleres y modistas cercanas.",
          "locationAlwaysPermission": "Permite a Hemly acceder a tu ubicación siempre.",
          "locationWhenInUsePermission": "Permite a Hemly acceder a tu ubicación mientras usas la aplicación para mostrar modistas y talleres cercanos.",
          "isAndroidBackgroundLocationEnabled": true,
          "isAndroidForegroundServiceEnabled": true
        }
      ]
    ]
  }
};
