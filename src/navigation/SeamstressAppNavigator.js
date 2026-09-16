import React from 'react';
import { Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/Colors';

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

    const bottomPadding = Platform.OS === 'ios'
        ? Math.max(insets.bottom, 24)
        : (insets.bottom > 20 ? insets.bottom + 10 : 45);

    const tabHeight = (Platform.OS === 'ios' ? 58 : 54) + bottomPadding;

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName;

                    if (route.name === 'Dashboard') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'Clients') {
                        iconName = focused ? 'people' : 'people-outline';
                    } else if (route.name === 'Patterns') {
                        iconName = focused ? 'cut' : 'cut-outline';
                    } else if (route.name === 'Payments') {
                        iconName = focused ? 'card' : 'card-outline';
                    } else if (route.name === 'Profile') {
                        iconName = focused ? 'person' : 'person-outline';
                    } else if (route.name === 'Chat') {
                        iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: 'gray',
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
            })}
        >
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
                options={{ title: 'Patrones', tabBarLabel: 'Patrones' }} 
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
