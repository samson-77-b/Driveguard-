import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useColors } from "@/hooks/useColors";

interface SOSButtonProps {
  onPress: () => void;
  size?: number;
}

export function SOSButton({ onPress, size = 120 }: SOSButtonProps) {
  const colors = useColors();
  const pulse1 = useRef(new Animated.Value(1)).current;
  const pulse2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animate = () => {
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulse1, { toValue: 1.4, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
            Animated.timing(pulse2, { toValue: 1.7, duration: 1200, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(pulse1, { toValue: 1, duration: 600, easing: Easing.in(Easing.ease), useNativeDriver: true }),
            Animated.timing(pulse2, { toValue: 1, duration: 600, easing: Easing.in(Easing.ease), useNativeDriver: true }),
          ]),
          Animated.delay(800),
        ])
      ).start();
    };
    animate();
    return () => {
      pulse1.stopAnimation();
      pulse2.stopAnimation();
    };
  }, []);

  const handlePress = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    onPress();
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.85} style={styles.container}>
      <Animated.View style={[styles.ring, {
        width: size * 1.7, height: size * 1.7, borderRadius: size * 0.85,
        backgroundColor: colors.primary + "15",
        transform: [{ scale: pulse2 }],
      }]} />
      <Animated.View style={[styles.ring, {
        width: size * 1.4, height: size * 1.4, borderRadius: size * 0.7,
        backgroundColor: colors.primary + "25",
        transform: [{ scale: pulse1 }],
      }]} />
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.88}
        style={[styles.button, {
          width: size, height: size, borderRadius: size / 2,
          backgroundColor: colors.primary,
        }]}
      >
        <Text style={[styles.label, { fontSize: size * 0.22 }]}>SOS</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF3B30",
    shadowOpacity: 0.6,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  label: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    letterSpacing: 3,
  },
});
