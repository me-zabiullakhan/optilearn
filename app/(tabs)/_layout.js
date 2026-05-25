import React from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#4f46e5',
        tabBarInactiveTintColor: '#697386',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e9ebf5',
          height: 74,
          paddingBottom: 8,
          paddingTop: 8,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons color={color} name="view-dashboard" size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="fees"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'My Academy',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons color={color} name="account-circle" size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
