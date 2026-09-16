import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { Colors } from './src/constants/Colors';

// Navigation imports
import AuthNavigator from './src/navigation/AuthNavigator';
import CustomerAppNavigator from './src/navigation/CustomerAppNavigator';
import SeamstressAppNavigator from './src/navigation/SeamstressAppNavigator';

const RootNavigator = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
    },
});
