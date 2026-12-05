import './src/constants/applyGlobalFont';
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {
    useFonts,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { Colors } from './src/constants/Colors';
import IntroSplash from './src/components/IntroSplash';

// Navigation imports
import AuthNavigator from './src/navigation/AuthNavigator';
import CustomerAppNavigator from './src/navigation/CustomerAppNavigator';
import SeamstressAppNavigator from './src/navigation/SeamstressAppNavigator';

// La pantalla nativa se queda hasta que la animación de entrada toma el relevo.
SplashScreen.preventAutoHideAsync().catch(() => {});

const RootNavigator = () => {
    const { user, loading } = useAuth();
    const [introDone, setIntroDone] = useState(false);
    // Si la fuente falla (sin red en web), la app sigue con la del sistema.
    const [fontsLoaded, fontError] = useFonts({
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
        Inter_700Bold,
        Inter_800ExtraBold,
    });
    const ready = !loading && (fontsLoaded || !!fontError);

    return (
        <View style={styles.root}>
            {ready && (
                <NavigationContainer>
                    {user ? (
                        user.role === 'customer' ? (
                            <CustomerAppNavigator />
                        ) : (
                            <SeamstressAppNavigator />
                        )
                    ) : (
                        <AuthNavigator />
                    )}
                </NavigationContainer>
            )}
            {!introDone && (
                <IntroSplash
                    ready={ready}
                    onFinish={() => setIntroDone(true)}
                />
            )}
        </View>
    );
};

export default function App() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <RootNavigator />
            </AuthProvider>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: Colors.background,
    },
});
