console.log('App.js: Bundle is starting execution...');
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, View, Text } from 'react-native';

// Navigation imports
import AuthNavigator from './src/navigation/AuthNavigator';
import CustomerAppNavigator from './src/navigation/CustomerAppNavigator';
import SeamstressAppNavigator from './src/navigation/SeamstressAppNavigator';

const RootNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    console.log('App: Still loading...');
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'yellow' }}>
        <ActivityIndicator size="large" color="blue" />
        <Text style={{ marginTop: 20, fontSize: 20, color: 'black' }}>Cargando Aplicación...</Text>
        <Text style={{ marginTop: 10, color: 'red' }}>Si ves esto, la app está viva.</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? (
        user.role === 'customer' ? 
          <CustomerAppNavigator /> : 
          <SeamstressAppNavigator />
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
