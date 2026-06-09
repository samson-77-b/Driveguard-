import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import { Animated, Easing, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const TOTAL = 10;
const SIZE = 180;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function SOSCountdownModal() {
  const { sosConfirming, sosCountdown, cancelSOS, dispatchSOSNow } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const flashAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const arcAnim = useRef(new Animated.Value(CIRCUMFERENCE)).current;
  const flashLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (sosConfirming) {
      scaleAnim.setValue(0.8);
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 7, tension: 80 }).start();

      flashLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(flashAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
          Animated.timing(flashAnim, { toValue: 0.4, duration: 600, useNativeDriver: true }),
        ])
      );
      flashLoop.current.start();

      Animated.timing(arcAnim, {
        toValue: 0,
        duration: TOTAL * 1000,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else {
      flashLoop.current?.stop();
      flashAnim.setValue(0);
      arcAnim.setValue(CIRCUMFERENCE);
    }

    return () => {
      flashLoop.current?.stop();
    };
  }, [sosConfirming]);

  // Haptic tick every second
  useEffect(() => {
    if (sosConfirming && sosCountdown !== null && sosCountdown > 0 && sosCountdown <= 5) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [sosCountdown]);

  if (!sosConfirming) return null;

  const count = sosCountdown ?? 0;
  const isUrgent = count <= 3;

  return (
    <Modal visible={sosConfirming} transparent animationType="fade" statusBarTranslucent>
      <Animated.View style={[styles.overlay, { opacity: flashAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0.97] }) }]}>
        <Animated.View style={[styles.modal, { transform: [{ scale: scaleAnim }], paddingBottom: insets.bottom + 24, paddingTop: insets.top + 20 }]}>

          {/* Header */}
          <View style={styles.banner}>
            <MaterialCommunityIcons name="alert-circle" size={28} color="#FFFFFF" />
            <Text style={styles.bannerText}>SOS CONFIRMATION</Text>
          </View>

          <Text style={styles.subtitle}>Hold on — are you actually in danger?</Text>

          {/* Circular countdown */}
          <View style={styles.circleContainer}>
            <View style={[styles.circleTrack, { borderColor: "#3A0000" }]} />
            {/* SVG-like arc using rotating border trick */}
            <Animated.View
              style={[
                styles.arcFill,
                {
                  borderColor: isUrgent ? "#FF3B30" : "#FF9500",
                  opacity: flashAnim.interpolate({ inputRange: [0.4, 1], outputRange: [0.8, 1] }),
                },
              ]}
            />
            <View style={styles.circleCenter}>
              <Text style={[styles.countdownNum, { color: isUrgent ? "#FF3B30" : "#FF9500" }]}>
                {count}
              </Text>
              <Text style={styles.countdownLabel}>seconds</Text>
            </View>
          </View>

          <Text style={[styles.warningText, { color: isUrgent ? "#FF3B30" : "#FF9500" }]}>
            {isUrgent
              ? "⚠️ SOS sending very soon!"
              : `Emergency alert will fire in ${count}s`}
          </Text>

          {/* Cancel — I'm Safe */}
          <TouchableOpacity style={styles.safeBtn} onPress={cancelSOS} activeOpacity={0.85}>
            <MaterialCommunityIcons name="check-circle" size={26} color="#FFFFFF" />
            <Text style={styles.safeBtnText}>I'M SAFE — CANCEL SOS</Text>
          </TouchableOpacity>

          {/* Send now */}
          <TouchableOpacity style={styles.sendNowBtn} onPress={dispatchSOSNow} activeOpacity={0.85}>
            <MaterialCommunityIcons name="send" size={18} color="#FF3B30" />
            <Text style={styles.sendNowText}>SEND SOS NOW</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            Tap "I'm Safe" to cancel. Nothing will be sent.
          </Text>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#0D0000",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: "88%",
    backgroundColor: "#180000",
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#FF3B30",
    alignItems: "center",
    overflow: "hidden",
    paddingHorizontal: 24,
    gap: 16,
  },
  banner: {
    width: "120%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    backgroundColor: "#FF3B30",
    marginBottom: 4,
  },
  bannerText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: 3,
  },
  subtitle: {
    color: "#EBEBF5",
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  circleContainer: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  circleTrack: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    borderColor: "#3A0000",
  },
  arcFill: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    borderTopColor: "transparent",
    borderRightColor: "transparent",
    borderLeftColor: "transparent",
  },
  circleCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  countdownNum: {
    fontSize: 64,
    fontFamily: "Inter_700Bold",
    lineHeight: 72,
  },
  countdownLabel: {
    color: "#8E8E93",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  warningText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  safeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#30D158",
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 28,
    width: "100%",
    justifyContent: "center",
    shadowColor: "#30D158",
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  safeBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
  sendNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#FF3B30",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  sendNowText: {
    color: "#FF3B30",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  hint: {
    color: "#636366",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingBottom: 4,
  },
});
