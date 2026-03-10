import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';

// Seamstress Screen Imports
import DashboardScreen from '../Seamstress/Dashboard/DashboardScreen';
// import SeamstressClientsScreen from '../Seamstress/SeamstressClientsScreen';
// import SeamstressPatternsScreen from '../Seamstress/SeamstressPatternsScreen';
// import SeamstressPaymentsScreen from '../Seamstress/SeamstressPaymentsScreen';
// import SeamstressProfileScreen from '../Seamstress/SeamstressProfileScreen';
// import AddClientScreen from '../Seamstress/AddClientScreen';
// import AddMeasurementScreen from '../Seamstress/AddMeasurementScreen';
// import MeasurementsScreen from '../Seamstress/MeasurementsScreen';
// import AddPatternScreen from '../Seamstress/AddPatternScreen';
// import AddPaymentScreen from '../Seamstress/AddPaymentScreen';
// import FabricAIScreen from '../Seamstress/FabricAIScreen';
// import MapScreen from '../Seamstress/MapScreen';
// import SeamstressChatScreen from '../Seamstress/SeamstressChatScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const SeamstressTabNavigator = () => {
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
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: 'gray',
            })}
        >
            <Tab.Screen name="Dashboard" component={DashboardScreen} />
            {/* <Tab.Screen name="Clients" component={SeamstressClientsScreen} /> */}
            {/* <Tab.Screen name="Patterns" component={SeamstressPatternsScreen} /> */}
            {/* <Tab.Screen name="Payments" component={SeamstressPaymentsScreen} /> */}
            {/* <Tab.Screen name="Profile" component={SeamstressProfileScreen} /> */}
        </Tab.Navigator>
    );
};

const SeamstressAppNavigator = () => {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={SeamstressTabNavigator} />
            {/* <Stack.Screen name="AddClient" component={AddClientScreen} /> */}
            {/* <Stack.Screen name="AddMeasurement" component={AddMeasurementScreen} /> */}
            {/* <Stack.Screen name="Measurements" component={MeasurementsScreen} /> */}
            {/* <Stack.Screen name="AddPattern" component={AddPatternScreen} /> */}
            {/* <Stack.Screen name="AddPayment" component={AddPaymentScreen} /> */}
            {/* <Stack.Screen name="FabricAI" component={FabricAIScreen} /> */}
            {/* <Stack.Screen name="Map" component={MapScreen} /> */}
            {/* <Stack.Screen name="Chat" component={SeamstressChatScreen} /> */}
        </Stack.Navigator>
    );
};

export default SeamstressAppNavigator;
