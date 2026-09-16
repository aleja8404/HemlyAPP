import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
    
    // Garantizar que en Android con botones virtuales (triángulo, círculo, cuadrado) los íconos queden por encima
    const bottomPadding = Platform.OS === 'ios'
        ? Math.max(insets.bottom, 24)
        : (insets.bottom > 20 ? insets.bottom + 10 : 45);

    const tabHeight = (Platform.OS === 'ios' ? 58 : 54) + bottomPadding;

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: Colors?.primary || '#7C3AED',
                tabBarInactiveTintColor: '#9CA3AF',
                tabBarStyle: {
                    height: tabHeight,
                    paddingBottom: bottomPadding,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: '#E5E7EB',
                    backgroundColor: '#FFFFFF',
                    elevation: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                    marginBottom: 2,
                },
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName = 'ellipse-outline';

                    switch (route.name) {
                        case 'Inicio':
                            iconName = focused ? 'home' : 'home-outline';
                            break;

                        case 'Mapa':
                            iconName = focused ? 'map' : 'map-outline';
                            break;

                        case 'Pedidos':
                            iconName = focused ? 'bag-handle' : 'bag-handle-outline';
                            break;

                        case 'Chat':
                            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
                            break;

                        case 'Perfil':
                            iconName = focused ? 'person' : 'person-outline';
                            break;

                        default:
                            iconName = 'ellipse-outline';
                    }

                    return (
                        <Ionicons
                            name={iconName}
                            size={size}
                            color={color}
                        />
                    );
                },
            })}
        >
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
