import React from 'react';
import { tabScreenOptions } from './tabStyles';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_ICONS = {
    Dashboard: 'home',
    Clients: 'people',
    Patterns: 'cut',
    Payments: 'wallet',
    Chat: 'chatbubble',
    Profile: 'person',
};

// Seamstress Screen Imports
import DashboardScreen from '../Seamstress/Dashboard/DashboardScreen';
import SeamstressClientsScreen from '../Seamstress/SeamstressClientsScreen';
import SeamstressPatternsScreen from '../Seamstress/SeamstressPatternsScreen';
import SeamstressPaymentsScreen from '../Seamstress/SeamstressPaymentsScreen';
import SeamstressProfileScreen from '../Seamstress/SeamstressProfileScreen';
import AddClientScreen from '../Seamstress/AddClientScreen';
import AddMeasurementScreen from '../Seamstress/AddMeasurementScreen';
import MeasurementsScreen from '../Seamstress/MeasurementsScreen';
import AddPatternScreen from '../Seamstress/AddPatternScreen';
import AddPaymentScreen from '../Seamstress/AddPaymentScreen';
import FabricAIScreen from '../Seamstress/FabricAIScreen';
import SeamstressChatScreen from '../Seamstress/SeamstressChatScreen';
import SeamstressChatListScreen from '../Seamstress/SeamstressChatListScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const SeamstressTabNavigator = () => {
    const insets = useSafeAreaInsets();

    return (
        <Tab.Navigator screenOptions={tabScreenOptions({ insets, iconFor: (name) => TAB_ICONS[name] })}>
            <Tab.Screen 
                name="Dashboard" 
                component={DashboardScreen} 
                options={{ title: 'Inicio', tabBarLabel: 'Inicio' }} 
            />
            <Tab.Screen 
                name="Clients" 
                component={SeamstressClientsScreen} 
                options={{ title: 'Clientes', tabBarLabel: 'Clientes' }} 
            />
            <Tab.Screen 
                name="Patterns" 
                component={SeamstressPatternsScreen} 
                options={{ title: 'Moldes', tabBarLabel: 'Moldes' }}
            />
            <Tab.Screen 
                name="Payments" 
                component={SeamstressPaymentsScreen} 
                options={{ title: 'Pagos', tabBarLabel: 'Pagos' }} 
            />
            <Tab.Screen 
                name="Chat" 
                component={SeamstressChatListScreen} 
                options={{ title: 'Mensajes', tabBarLabel: 'Mensajes' }} 
            />
            <Tab.Screen 
                name="Profile" 
                component={SeamstressProfileScreen} 
                options={{ title: 'Perfil', tabBarLabel: 'Perfil' }} 
            />
        </Tab.Navigator>
    );
};

const SeamstressAppNavigator = () => {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={SeamstressTabNavigator} />
            <Stack.Screen name="AddClient" component={AddClientScreen} />
            <Stack.Screen name="AddMeasurement" component={AddMeasurementScreen} />
            <Stack.Screen name="Measurements" component={MeasurementsScreen} />
            <Stack.Screen name="AddPattern" component={AddPatternScreen} />
            <Stack.Screen name="AddPayment" component={AddPaymentScreen} />
            <Stack.Screen name="FabricAI" component={FabricAIScreen} />
            <Stack.Screen name="ChatScreen" component={SeamstressChatScreen} />
        </Stack.Navigator>
    );
};

export default SeamstressAppNavigator;
