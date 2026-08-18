import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';

// Customer Screen Imports
import CustomerDashboardScreen from '../Seamstress/Customer/CustomerDashboardScreen';
import MapScreen from '../screens/Map/MapScreen';
import WebMapScreen from '../screens/Map/WebMapScreen';
import OrdersScreen from '../Seamstress/Customer/OrdersScreen';
import ChatListScreen from '../Seamstress/Customer/ChatListScreen';
import CustomerProfileScreen from '../Seamstress/Customer/CustomerProfileScreen';
import OrderDetailScreen from '../Seamstress/Customer/OrderDetailScreen';
import ChatScreen from '../screens/Map/ChatScreen';
import MeasurementsScreen from '../Seamstress/Customer/MeasurementsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const CustomerTabNavigator = () => {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName;

                    if (route.name === 'Dashboard') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'Map') {
                        iconName = focused ? 'map' : 'map-outline';
                    } else if (route.name === 'Orders') {
                        iconName = focused ? 'list' : 'list-outline';
                    } else if (route.name === 'Chat') {
                        iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
                    } else if (route.name === 'Profile') {
                        iconName = focused ? 'person' : 'person-outline';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: 'gray',
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                },
            })}
        >
            <Tab.Screen 
                name="Dashboard" 
                component={CustomerDashboardScreen} 
                options={{ title: 'Inicio', tabBarLabel: 'Inicio' }} 
            />
            <Tab.Screen 
                name="Map" 
                component={Platform.OS === 'web' ? WebMapScreen : MapScreen} 
                options={{ title: 'Modistas', tabBarLabel: 'Modistas' }} 
            />
            <Tab.Screen 
                name="Orders" 
                component={OrdersScreen} 
                options={{ title: 'Pedidos', tabBarLabel: 'Pedidos' }} 
            />
            <Tab.Screen 
                name="Chat" 
                component={ChatListScreen} 
                options={{ title: 'Mensajes', tabBarLabel: 'Mensajes' }} 
            />
            <Tab.Screen 
                name="Profile" 
                component={CustomerProfileScreen} 
                options={{ title: 'Perfil', tabBarLabel: 'Perfil' }} 
            />
        </Tab.Navigator>
    );
};

const CustomerAppNavigator = () => {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={CustomerTabNavigator} />
            <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
            <Stack.Screen name="ChatScreen" component={ChatScreen} />
            <Stack.Screen name="Measurements" component={MeasurementsScreen} />
        </Stack.Navigator>
    );
};

export default CustomerAppNavigator;
