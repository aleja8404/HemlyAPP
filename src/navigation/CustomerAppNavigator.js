import React from 'react';
import { tabScreenOptions } from './tabStyles';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_ICONS = {
    Inicio: 'home',
    Mapa: 'map',
    Pedidos: 'shirt',
    Chat: 'chatbubble',
    Perfil: 'person',
};

// Customer Screens
import CustomerDashboardScreen from '../Seamstress/Customer/CustomerDashboardScreen';
import MapScreen from '../screens/Map/MapScreen';
import OrdersScreen from '../Seamstress/Customer/OrdersScreen';
import ChatListScreen from '../Seamstress/Customer/ChatListScreen';
import CustomerProfileScreen from '../Seamstress/Customer/CustomerProfileScreen';
import OrderDetailScreen from '../Seamstress/Customer/OrderDetailScreen';
import ChatScreen from '../screens/Map/ChatScreen';
import MeasurementsScreen from '../Seamstress/Customer/MeasurementsScreen';
import SeamstressDetailScreen from '../Seamstress/Customer/SeamstressDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/**
 * Navegación principal del cliente
 */
const CustomerTabNavigator = () => {
    const insets = useSafeAreaInsets();

    return (
        <Tab.Navigator screenOptions={tabScreenOptions({ insets, iconFor: (name) => TAB_ICONS[name] })}>
            <Tab.Screen
                name="Inicio"
                component={CustomerDashboardScreen}
            />

            <Tab.Screen
                name="Mapa"
                component={MapScreen}
            />

            <Tab.Screen
                name="Pedidos"
                component={OrdersScreen}
            />

            <Tab.Screen
                name="Chat"
                component={ChatListScreen}
                options={{ tabBarLabel: 'Mensajes' }}
            />

            <Tab.Screen
                name="Perfil"
                component={CustomerProfileScreen}
            />
        </Tab.Navigator>
    );
};

/**
 * Navegación completa del cliente.
 *
 * MainTabs contiene las pestañas principales.
 * Las demás pantallas se abren encima de ellas.
 */
const CustomerAppNavigator = () => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen
                name="MainTabs"
                component={CustomerTabNavigator}
            />

            <Stack.Screen
                name="OrderDetail"
                component={OrderDetailScreen}
            />

            <Stack.Screen
                name="ChatScreen"
                component={ChatScreen}
            />

            <Stack.Screen
                name="Measurements"
                component={MeasurementsScreen}
            />

            <Stack.Screen
                name="SeamstressDetail"
                component={SeamstressDetailScreen}
            />
        </Stack.Navigator>
    );
};

export default CustomerAppNavigator;
