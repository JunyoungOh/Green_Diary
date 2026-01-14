import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppProvider } from './src/context/AppContext';
import DiaryScreen from './src/screens/DiaryScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import NotesScreen from './src/screens/NotesScreen';
import FortuneScreen from './src/screens/FortuneScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

const PRIMARY_COLOR = '#2BEE2B';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <Tab.Navigator
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: PRIMARY_COLOR,
              tabBarInactiveTintColor: '#9ca3af',
              tabBarStyle: {
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderTopWidth: 0,
                elevation: 0,
                shadowOpacity: 0.05,
                shadowRadius: 10,
                height: 80,
                paddingBottom: 20,
                paddingTop: 10,
              },
              tabBarLabelStyle: {
                display: 'none',
              },
            }}
          >
            <Tab.Screen
              name="Diary"
              component={DiaryScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="square-edit-outline" size={28} color={color} />
                ),
              }}
            />
            <Tab.Screen
              name="Calendar"
              component={CalendarScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="calendar-month" size={28} color={color} />
                ),
              }}
            />
            <Tab.Screen
              name="Schedule"
              component={ScheduleScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="checkbox-marked-outline" size={28} color={color} />
                ),
              }}
            />
            <Tab.Screen
              name="Notes"
              component={NotesScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="note-multiple" size={28} color={color} />
                ),
              }}
            />
            <Tab.Screen
              name="Fortune"
              component={FortuneScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="auto-fix" size={28} color={color} />
                ),
              }}
            />
            <Tab.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                tabBarIcon: ({ color, size }) => (
                  <MaterialCommunityIcons name="cog" size={28} color={color} />
                ),
              }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
}
