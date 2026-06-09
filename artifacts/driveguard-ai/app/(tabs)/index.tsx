import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { SOSButton } from "@/components/SOSButton";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMonitoring, toggleMonitoring, location, safetyScore, sessionDistance, lastEvent, startSOSConfirmation } = useApp();
  const statusPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isMonitoring) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(statusPulse, { toValue: 1.3, duration: 800, useNativeDriver: true }),
          Animated.timing(statusPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      statusPulse.setValue(1);
    }
  }, [isMonitoring]);

  const speedKmh = Math.round(location?.speed ?? 0);
  const distKm = (sessionDistance / 1000).toFixed(1);
  const gpsStatus = location ? "Active" : "Searching";
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const scoreColor = safetyScore >= 80 ? colors.accent : safetyScore >= 60 ? colors.warning : colors.primary;

  const severityColors: Record<string, string> = {
    minor: "#FF9500", moderate: "#FF6B00", severe: "#FF3B30", critical: "#D00000",
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>DriveGuard</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>AI Safety System</Text>
        </View>
        <View style={styles.statusIndicators}>
          <View style={styles.indicator}>
            <Animated.View style={[styles.dot, { backgroundColor: location ? colors.accent : colors.warning, transform: [{ scale: location && isMonitoring ? statusPulse : 1 }] }]} />
            <Text style={[styles.indicatorText, { color: colors.mutedForeground }]}>{gpsStatus}</Text>
          </View>
        </View>
      </View>

      <GlassCard style={styles.monitorCard} elevated>
        <View style={styles.monitorRow}>
          <View>
            <Text style={[styles.monitorLabel, { color: colors.mutedForeground }]}>Crash Detection</Text>
            <Text style={[styles.monitorStatus, { color: isMonitoring ? colors.accent : colors.mutedForeground }]}>
              {isMonitoring ? "● Active" : "○ Inactive"}
            </Text>
          </View>
          <Switch
            value={isMonitoring}
            onValueChange={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); toggleMonitoring(); }}
            trackColor={{ false: colors.muted, true: colors.accent + "80" }}
            thumbColor={isMonitoring ? colors.accent : colors.mutedForeground}
          />
        </View>
        {isMonitoring && (
          <View style={[styles.sessionRow, { borderTopColor: colors.border }]}>
            <View style={styles.sessionStat}>
              <MaterialCommunityIcons name="speedometer" size={16} color={colors.primary} />
              <Text style={[styles.sessionValue, { color: colors.foreground }]}>{speedKmh} km/h</Text>
            </View>
            <View style={styles.sessionStat}>
              <MaterialCommunityIcons name="map-marker-distance" size={16} color={colors.accent} />
              <Text style={[styles.sessionValue, { color: colors.foreground }]}>{distKm} km</Text>
            </View>
            <View style={styles.sessionStat}>
              <MaterialCommunityIcons name="crosshairs-gps" size={16} color={colors.warning} />
              <Text style={[styles.sessionValue, { color: colors.foreground }]}>
                {location ? `±${Math.round(location.accuracy)}m` : "—"}
              </Text>
            </View>
          </View>
        )}
      </GlassCard>

      <View style={styles.scoreRow}>
        <GlassCard style={styles.scoreCard}>
          <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>Safety Score</Text>
          <Text style={[styles.scoreValue, { color: scoreColor }]}>{safetyScore}</Text>
          <View style={[styles.scoreBar, { backgroundColor: colors.muted }]}>
            <View style={[styles.scoreBarFill, { backgroundColor: scoreColor, width: `${safetyScore}%` as any }]} />
          </View>
          <Text style={[styles.scoreStatus, { color: scoreColor }]}>
            {safetyScore >= 80 ? "Excellent" : safetyScore >= 60 ? "Fair" : "At Risk"}
          </Text>
        </GlassCard>

        <GlassCard style={styles.statsCard}>
          <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>Session</Text>
          <Text style={[styles.sessionBigValue, { color: colors.foreground }]}>{distKm}</Text>
          <Text style={[styles.sessionUnit, { color: colors.mutedForeground }]}>kilometers</Text>
          <View style={[styles.sessionSubRow]}>
            <Text style={[styles.sessionSubText, { color: colors.mutedForeground }]}>
              {speedKmh > 0 ? `${speedKmh} km/h now` : isMonitoring ? "Stationary" : "Not monitoring"}
            </Text>
          </View>
        </GlassCard>
      </View>

      {lastEvent && (
        <GlassCard style={styles.lastEventCard}>
          <View style={styles.lastEventHeader}>
            <MaterialCommunityIcons name="history" size={16} color={colors.mutedForeground} />
            <Text style={[styles.lastEventTitle, { color: colors.mutedForeground }]}>Last Detected Event</Text>
          </View>
          <View style={styles.lastEventBody}>
            <View style={[styles.severityDot, { backgroundColor: severityColors[lastEvent.severity] ?? colors.warning }]} />
            <View>
              <Text style={[styles.lastEventSeverity, { color: colors.foreground }]}>
                {lastEvent.severity.charAt(0).toUpperCase() + lastEvent.severity.slice(1)} Impact
              </Text>
              <Text style={[styles.lastEventTime, { color: colors.mutedForeground }]}>
                {new Date(lastEvent.timestamp).toLocaleString()}
              </Text>
            </View>
            <Text style={[styles.lastEventAlert, { color: lastEvent.alertSent ? colors.primary : colors.accent }]}>
              {lastEvent.alertSent ? "Alert Sent" : "Dismissed"}
            </Text>
          </View>
        </GlassCard>
      )}

      <View style={styles.sosContainer}>
        <SOSButton onPress={startSOSConfirmation} size={130} />
        <Text style={[styles.sosHint, { color: colors.mutedForeground }]}>Hold for emergency SOS</Text>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity style={[styles.quickBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.push("/(tabs)/nearby")}>
          <MaterialCommunityIcons name="hospital-marker" size={22} color={colors.primary} />
          <Text style={[styles.quickBtnText, { color: colors.foreground }]}>Nearby</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.push("/(tabs)/guides")}>
          <MaterialCommunityIcons name="book-open-variant" size={22} color={colors.accent} />
          <Text style={[styles.quickBtnText, { color: colors.foreground }]}>Guides</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.push("/bystander")}>
          <MaterialCommunityIcons name="account-group" size={22} color={colors.warning} />
          <Text style={[styles.quickBtnText, { color: colors.foreground }]}>Bystander</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusIndicators: { flexDirection: "row", gap: 12, alignItems: "center" },
  indicator: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  indicatorText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  monitorCard: { gap: 0 },
  monitorRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  monitorLabel: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 4 },
  monitorStatus: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sessionRow: { flexDirection: "row", justifyContent: "space-around", marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  sessionStat: { flexDirection: "row", alignItems: "center", gap: 6 },
  sessionValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  scoreRow: { flexDirection: "row", gap: 14 },
  scoreCard: { flex: 1, gap: 6 },
  statsCard: { flex: 1, gap: 4 },
  scoreLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  scoreValue: { fontSize: 42, fontFamily: "Inter_700Bold", lineHeight: 50 },
  scoreBar: { height: 4, borderRadius: 2, overflow: "hidden", marginTop: 4 },
  scoreBarFill: { height: "100%", borderRadius: 2 },
  scoreStatus: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sessionBigValue: { fontSize: 36, fontFamily: "Inter_700Bold", lineHeight: 44 },
  sessionUnit: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sessionSubRow: { marginTop: 4 },
  sessionSubText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  lastEventCard: {},
  lastEventHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  lastEventTitle: { fontSize: 12, fontFamily: "Inter_400Regular" },
  lastEventBody: { flexDirection: "row", alignItems: "center", gap: 10 },
  severityDot: { width: 10, height: 10, borderRadius: 5 },
  lastEventSeverity: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  lastEventTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  lastEventAlert: { marginLeft: "auto", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sosContainer: { alignItems: "center", paddingVertical: 16 },
  sosHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 12 },
  quickActions: { flexDirection: "row", gap: 10 },
  quickBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 16, borderWidth: 1, gap: 6 },
  quickBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
