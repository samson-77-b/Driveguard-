import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Alert, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { GlassCard } from "@/components/GlassCard";
import type { Incident } from "@/context/AppContext";

const SEVERITY_CONFIG = {
  minor: { label: "Minor", color: "#FF9500", icon: "alert" as const },
  moderate: { label: "Moderate", color: "#FF6B00", icon: "alert-circle" as const },
  severe: { label: "Severe", color: "#FF3B30", icon: "car-crash" as const },
  critical: { label: "Critical", color: "#D00000", icon: "car-emergency" as const },
};

function IncidentCard({ incident }: { incident: Incident }) {
  const colors = useColors();
  const config = SEVERITY_CONFIG[incident.severity] ?? SEVERITY_CONFIG.minor;
  const date = new Date(incident.timestamp);

  return (
    <GlassCard style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBg, { backgroundColor: config.color + "20" }]}>
          <MaterialCommunityIcons name={config.icon} size={20} color={config.color} />
        </View>
        <View style={styles.headerInfo}>
          <View style={styles.headerRow}>
            <Text style={[styles.severityLabel, { color: config.color }]}>{config.label} Impact</Text>
            <View style={[styles.alertBadge, { backgroundColor: incident.alertSent ? colors.primary + "20" : colors.accent + "20" }]}>
              <Text style={[styles.alertBadgeText, { color: incident.alertSent ? colors.primary : colors.accent }]}>
                {incident.alertSent ? "Alert Sent" : "Dismissed"}
              </Text>
            </View>
          </View>
          <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
            {date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
      </View>
      <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="speedometer" size={14} color={colors.mutedForeground} />
          <Text style={[styles.statValue, { color: colors.foreground }]}>{Math.round(incident.speed)} km/h</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="weight" size={14} color={colors.mutedForeground} />
          <Text style={[styles.statValue, { color: colors.foreground }]}>{incident.impactForce.toFixed(1)} m/s²</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="map-marker" size={14} color={colors.mutedForeground} />
          <Text style={[styles.statValue, { color: colors.foreground }]} numberOfLines={1}>
            {incident.location.length > 18 ? incident.location.slice(0, 18) + "…" : incident.location}
          </Text>
        </View>
      </View>
    </GlassCard>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { incidents, clearHistory } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const totalAlerts = incidents.filter(i => i.alertSent).length;
  const severeCrashes = incidents.filter(i => i.severity === "severe" || i.severity === "critical").length;

  const confirmClear = () => {
    Alert.alert("Clear History", "All incident records will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: clearHistory },
    ]);
  };

  return (
    <FlatList
      data={incidents}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <IncidentCard incident={item} />}
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListHeaderComponent={() => (
        <View style={styles.listHeader}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.foreground }]}>Incident History</Text>
            {incidents.length > 0 && (
              <TouchableOpacity onPress={confirmClear}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>
          {incidents.length > 0 && (
            <GlassCard style={styles.summaryCard} elevated>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNumber, { color: colors.foreground }]}>{incidents.length}</Text>
                  <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total Events</Text>
                </View>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNumber, { color: colors.primary }]}>{totalAlerts}</Text>
                  <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Alerts Sent</Text>
                </View>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNumber, { color: "#D00000" }]}>{severeCrashes}</Text>
                  <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Severe+</Text>
                </View>
              </View>
            </GlassCard>
          )}
        </View>
      )}
      ListEmptyComponent={() => (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
            <MaterialCommunityIcons name="car-clock" size={40} color={colors.mutedForeground} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Incidents Recorded</Text>
          <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
            Start monitoring from the Dashboard to track your driving safety
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 0 },
  listHeader: { gap: 12, marginBottom: 12 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  summaryCard: { paddingVertical: 16 },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryItem: { flex: 1, alignItems: "center", gap: 4 },
  summaryNumber: { fontSize: 28, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  divider: { width: 1, height: 36 },
  card: {},
  cardHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 12 },
  iconBg: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1, gap: 4 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  severityLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  alertBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginLeft: "auto" },
  alertBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  dateText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, paddingTop: 12 },
  stat: { flexDirection: "row", alignItems: "center", gap: 4 },
  statValue: { fontSize: 12, fontFamily: "Inter_500Medium" },
  emptyContainer: { alignItems: "center", gap: 12, paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
});
