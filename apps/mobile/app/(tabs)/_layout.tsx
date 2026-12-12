import { Tabs } from 'expo-router'
import React from 'react'
import { Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { HapticTab } from '@/components/HapticTab'
import TabBarBackground from '@/components/ui/TabBarBackground'
import { Colors } from '@/app/constants/colors/Colors'
import { useColorScheme } from '@/hooks/useColorScheme'

export default function TabLayout() {
  const colorScheme = useColorScheme()

  return (
    <Tabs
      initialRouteName='camera'
      screenOptions={{
        tabBarActiveTintColor: '#007aff',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            position: 'absolute',
            height: 83,
            paddingBottom: 30,
          },
          default: {
            height: 60,
          },
        }),
      }}
    >
      <Tabs.Screen
        name='index'
        options={{
          title: '首页',
          tabBarIcon: ({ color }) => <Ionicons name='home' size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name='camera'
        options={{
          title: '拍照',
          tabBarIcon: ({ color }) => <Ionicons name='camera' size={22} color={color} />,
        }}
        initialParams={{ functionType: '英语翻译' }}
      />
      <Tabs.Screen
        name='history'
        options={{
          title: '历史',
          tabBarIcon: ({ color }) => <Ionicons name='time' size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name='settings'
        options={{
          title: '设置',
          tabBarIcon: ({ color }) => <Ionicons name='settings' size={22} color={color} />,
        }}
      />
    </Tabs>
  )
}
