import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export function EmergencyModal() {
  const { crashDetected, crashSeverity, countdown, impactForce, confidence, location, confirmSafe } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const flashAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (crashDetected) {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 6 }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(flashAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(flashAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
        ])
      ).start();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else {
      scaleAnim.setValue(0);
      flashAnim.setValue(0);
    }
  }, [crashDetected]);

  const severityColors: Record<string, string> = {
    minor: "#FF9500",
    moderate: "#FF6B00",
    severe: "#FF3B30",
    critical: "#D00000",
  };
  const sevColor = severityColors[crashSeverity] ?? colors.primary;

  if (!crashDetected) return null;

  return (
    <Modal visible={crashDetected} transparent animationType="fade" statusBarTranslucent>
      <Animated.View style={[styles.overlay, { opacity: flashAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 0.98] }) }]}>
        <Animated.View style={[styles.modal, { transform: [{ scale: scaleAnim }], paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
          <View style={[styles.severityBanner, { backgroundColor: sevColor }]}>
            <MaterialCommunityIcons name="car-crash" size={32} color="#FFFFFF" />
            <Text style={styles.bannerText}>CRASH DETECTED</Text>
          </View>

          <Text style={[styles.severityLabel, { color: sevColor }]}>
            {crashSeverity.toUpperCase()} IMPACT
          </Text>
          <Text style={styles.confidenceText}>{confidence}% confidence</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{impactForce.toFixed(1)}</Text>
              <Text style={styles.statLabel}>m/s² Impact</Text>
            </View>
            <View style={[styles.statDivider]} />
            <View style={styles.stat}>
              <Text style={[styles.statValue, { color: countdown !== null && countdown <= 3 ? "#FF3B30" : "#F5F5F7" }]}>
                {countdown !== null ? countdown : "—"}
              </Text>
              <Text style={styles.statLabel}>Seconds</Text>
            </View>
          </View>

          {location && (
            <Text style={styles.locationText}>
              {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
            </Text>
          )}

          <Text style={styles.warningText}>
            Emergency contacts will be notified in {countdown ?? 0}s
          </Text>

          <TouchableOpacity
            style={[styles.safeButton]}
            onPress={confirmSafe}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="check-circle" size={24} color="#FFFFFF" />
            <Text style={styles.safeButtonText}>I'M SAFE — CANCEL</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>Tap if you are conscious and uninjured</Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: "90%",
    backgroundColor: "#140000",
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#FF3B30",
    alignItems: "center",
    overflow: "hidden",
    paddingHorizontal: 24,
  },
  severityBanner: {
    width: "120%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 16,
    marginBottom: 24,
  },
  bannerText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: 3,
  },
  severityLabel: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
    marginBottom: 4,
  },
  confidenceText: {
    color: "#8E8E93",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 24,
  },
  stat: {
    alignItems: "center",
  },
  statValue: {
    color: "#F5F5F7",
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    color: "#8E8E93",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  statDivider: {
    width: 1,
    height: 48,
    backgroundColor: "#2C2C2E",
  },
  locationText: {
    color: "#8E8E93",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 16,
  },
  warningText: {
    color: "#FF9500",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 24,
  },
  safeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#30D158",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 32,
    width: "100%",
    justifyContent: "center",
    marginBottom: 12,
    shadowColor: "#30D158",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  safeButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  hint: {
    color: "#8E8E93",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 8,
  },
});
