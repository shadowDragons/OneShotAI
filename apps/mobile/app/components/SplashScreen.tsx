import React, { useEffect } from 'react'
import { View, Text, StyleSheet, Animated } from 'react-native'
import { FontAwesome } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import * as SplashScreenModule from 'expo-splash-screen'

interface SplashScreenProps {
  onFinish: () => void
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  // Animation value for the pulsing effect
  const pulseAnim = React.useRef(new Animated.Value(0)).current

  useEffect(() => {
    // Start the pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start()

    // Hide the native splash screen
    SplashScreenModule.hideAsync()

    // Auto-hide after 2 seconds
    const timer = setTimeout(() => {
      onFinish()
      // We will handle navigation using index redirects instead
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  // Interpolate the animation value for opacity
  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  })

  return (
    <LinearGradient colors={['#4b6cb7', '#182848']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
      {/* Status Bar Simulation - this is just visual, not functional */}
      <View style={styles.statusBar}>
        <Text style={styles.statusText}>9:41</Text>
        <View style={styles.statusIcons}>
          <FontAwesome name='signal' size={14} color='white' style={styles.icon} />
          <FontAwesome name='wifi' size={14} color='white' style={styles.icon} />
          <FontAwesome name='battery-full' size={14} color='white' style={styles.icon} />
        </View>
      </View>

      {/* Logo Container */}
      <View style={styles.logoContainer}>
        <FontAwesome name='eye' size={48} color='#4b6cb7' />
      </View>

      {/* App Name and Slogan */}
      <Text style={styles.appName}>AI一拍通</Text>
      <Text style={styles.slogan}>拍照解答，AI知晓</Text>

      {/* Pulsing Animation */}
      <Animated.View
        style={[
          styles.pulseContainer,
          {
            opacity: pulseOpacity,
          },
        ]}
      >
        <View style={styles.pulseDot} />
      </Animated.View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  statusText: {
    color: 'white',
    fontSize: 14,
  },
  statusIcons: {
    flexDirection: 'row',
  },
  icon: {
    marginLeft: 8,
  },
  logoContainer: {
    width: 120,
    height: 120,
    backgroundColor: 'white',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 16,
  },
  slogan: {
    fontSize: 18,
    color: 'white',
    opacity: 0.8,
    marginBottom: 40,
  },
  pulseContainer: {
    marginTop: 64,
  },
  pulseDot: {
    width: 48,
    height: 4,
    backgroundColor: 'white',
    borderRadius: 4,
  },
})

export default SplashScreen
