import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface SensorReading {
  x: number; y: number; z: number;
}

export default function DetectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isMonitoring, settings, impactForce, crashSeverity, confidence } = useApp();
  const [accel, setAccel] = useState<SensorReading>({ x: 0, y: 0, z: 0 });
  const [gyro, setGyro] = useState<SensorReading>({ x: 0, y: 0, z: 0 });
  const [liveForce, setLiveForce] = useState(0);
  const barAnim = useRef(new Animated.Value(0)).current;
  const accelSub = useRef<{ remove: () => void } | null>(null);
  const gyroSub = useRef<{ remove: () => void } | null>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    startSensors();
    return () => { accelSub.current?.remove(); gyroSub.current?.remove(); };
  }, []);

  const startSensors = async () => {
    if (Platform.OS === "web") return;
    try {
      const { Accelerometer, Gyroscope } = await import("expo-sensors");
      Accelerometer.setUpdateInterval(150);
      Gyroscope.setUpdateInterval(150);
      accelSub.current = Accelerometer.addListener(data => {
        setAccel({ x: +data.x.toFixed(3), y: +data.y.toFixed(3), z: +data.z.toFixed(3) });
        const mag = Math.sqrt(data.x ** 2 + data.y ** 2 + data.z ** 2);
        const force = Math.max(0, (mag - 1) * 9.81);
        setLiveForce(+force.toFixed(2));
        Animated.timing(barAnim, { toValue: Math.min(force / 30, 1), duration: 150, useNativeDriver: false }).start();
      });
      gyroSub.current = Gyroscope.addListener(data => {
        setGyro({ x: +data.x.toFixed(3), y: +data.y.toFixed(3), z: +data.z.toFixed(3) });
      });
    } catch {}
  };

  const severityConfig: Record<string, { label: string; color: string }> = {
    none: { label: "No Impact", color: colors.accent },
    minor: { label: "Minor Impact", color: "#FF9500" },
    moderate: { label: "Moderate Impact", color: "#FF6B00" },
    severe: { label: "Severe Crash", color: colors.primary },
    critical: { label: "Critical Accident", color: "#D00000" },
  };

  const currentSev = severityConfig[crashSeverity] ?? severityConfig.none;
  const barColor = barAnim.interpolate({ inputRange: [0, 0.33, 0.66, 1], outputRange: [colors.accent, "#FF9500", "#FF6B00", colors.primary] });

  const SensorRow = ({ label, data }: { label: string; data: SensorReading }) => (
    <View style={styles.sensorRow}>
      <Text style={[styles.sensorLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.sensorValues}>
        {(["x", "y", "z"] as const).map(axis => (
          <View key={axis} style={[styles.sensorVal, { backgroundColor: colors.muted }]}>
            <Text style={[styles.sensorAxis, { color: colors.mutedForeground }]}>{axis.toUpperCase()}</Text>
            <Text style={[styles.sensorNum, { color: colors.foreground }]}>{data[axis].toFixed(2)}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>AI Crash Detection</Text>
        <View style={[styles.statusChip, { backgroundColor: isMonitoring ? colors.accent + "20" : colors.muted }]}>
          <View style={[styles.statusDot, { backgroundColor: isMonitoring ? colors.accent : colors.mutedForeground }]} />
          <Text style={[styles.statusText, { color: isMonitoring ? colors.accent : colors.mutedForeground }]}>
            {isMonitoring ? "Monitoring" : "Inactive"}
          </Text>
        </View>
      </View>

      <GlassCard elevated style={styles.severityCard}>
        <View style={[styles.severityBadge, { backgroundColor: currentSev.color + "20", borderColor: currentSev.color + "40" }]}>
          <MaterialCommunityIcons name="car-crash" size={32} color={currentSev.color} />
        </View>
        <Text style={[styles.severityLabel, { color: currentSev.color }]}>{currentSev.label}</Text>
        {crashSeverity !== "none" && (
          <Text style={[styles.confidenceText, { color: colors.mutedForeground }]}>{confidence}% confidence</Text>
        )}
        <View style={styles.categories}>
          {["Minor", "Moderate", "Severe", "Critical"].map((cat, i) => {
            const sev = ["minor", "moderate", "severe", "critical"];
            const active = crashSeverity === sev[i];
            const catColors = [colors.accent, "#FF9500", "#FF6B00", colors.primary];
            return (
              <View key={cat} style={[styles.category, { backgroundColor: active ? catColors[i] + "30" : colors.muted, borderColor: active ? catColors[i] : "transparent" }]}>
                <Text style={[styles.categoryText, { color: active ? catColors[i] : colors.mutedForeground }]}>{cat}</Text>
              </View>
            );
          })}
        </View>
      </GlassCard>

      <GlassCard>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>Impact Force</Text>
        <View style={styles.forceRow}>
          <Text style={[styles.forceValue, { color: colors.foreground }]}>{liveForce.toFixed(1)}</Text>
          <Text style={[styles.forceUnit, { color: colors.mutedForeground }]}> m/s²</Text>
        </View>
        <View style={[styles.forceBar, { backgroundColor: colors.muted }]}>
          <Animated.View style={[styles.forceBarFill, { width: barAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }), backgroundColor: barColor }]} />
        </View>
        <View style={styles.thresholdRow}>
          <Text style={[styles.thresholdText, { color: colors.mutedForeground }]}>Threshold: {settings.sensitivity} m/s²</Text>
          <Text style={[styles.thresholdText, { color: colors.mutedForeground }]}>Max: 30 m/s²</Text>
        </View>
      </GlassCard>

      {Platform.OS !== "web" ? (
        <GlassCard>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Live Sensor Data</Text>
          <SensorRow label="Accelerometer (g)" data={accel} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <SensorRow label="Gyroscope (rad/s)" data={gyro} />
        </GlassCard>
      ) : (
        <GlassCard>
          <View style={styles.webNotice}>
            <MaterialCommunityIcons name="cellphone-arrow-down" size={32} color={colors.mutedForeground} />
            <Text style={[styles.webNoticeText, { color: colors.mutedForeground }]}>
              Open in Expo Go on your phone to access real accelerometer and gyroscope data
            </Text>
          </View>
        </GlassCard>
      )}

      <GlassCard>
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>AI Classification Model</Text>
        <View style={styles.modelDetails}>
          {[
            { range: "< 6 m/s²", sev: "Idle / Normal", color: colors.accent },
            { range: "6–15 m/s²", sev: "Minor Impact", color: "#FF9500" },
            { range: "15–22 m/s²", sev: "Moderate Impact", color: "#FF6B00" },
            { range: "22–30 m/s²", sev: "Severe Crash", color: colors.primary },
            { range: "> 30 m/s²", sev: "Critical Accident", color: "#D00000" },
          ].map(item => (
            <View key={item.range} style={styles.modelRow}>
              <View style={[styles.modelDot, { backgroundColor: item.color }]} />
              <Text style={[styles.modelRange, { color: colors.mutedForeground }]}>{item.range}</Text>
              <Text style={[styles.modelSev, { color: colors.foreground }]}>{item.sev}</Text>
            </View>
          ))}
        </View>
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  severityCard: { alignItems: "center", gap: 8, paddingVertical: 24 },
  severityBadge: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, marginBottom: 4 },
  severityLabel: { fontSize: 22, fontFamily: "Inter_700Bold" },
  confidenceText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  categories: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap", justifyContent: "center" },
  category: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  categoryText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  forceRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 10 },
  forceValue: { fontSize: 40, fontFamily: "Inter_700Bold" },
  forceUnit: { fontSize: 16, fontFamily: "Inter_400Regular" },
  forceBar: { height: 8, borderRadius: 4, overflow: "hidden", marginBottom: 8 },
  forceBarFill: { height: "100%", borderRadius: 4 },
  thresholdRow: { flexDirection: "row", justifyContent: "space-between" },
  thresholdText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  sensorRow: { gap: 8 },
  sensorLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sensorValues: { flexDirection: "row", gap: 8 },
  sensorVal: { flex: 1, padding: 10, borderRadius: 12, alignItems: "center" },
  sensorAxis: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  sensorNum: { fontSize: 14, fontFamily: "Inter_500Medium", marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  webNotice: { alignItems: "center", gap: 12, paddingVertical: 16 },
  webNoticeText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  modelDetails: { gap: 10 },
  modelRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  modelDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  modelRange: { fontSize: 12, fontFamily: "Inter_400Regular", width: 90 },
  modelSev: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
});
