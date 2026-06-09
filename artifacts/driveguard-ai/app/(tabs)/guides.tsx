import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome5 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GUIDES, EmergencyGuide } from "@/constants/guides";
import { useColors } from "@/hooks/useColors";

const SEVERITY_CONFIG = {
  critical: { label: "Critical", color: "#FF3B30" },
  high: { label: "High", color: "#FF9500" },
  moderate: { label: "Moderate", color: "#FFD60A" },
};

function GuideIcon({ guide }: { guide: EmergencyGuide }) {
  const colors = useColors();
  const sevColor = SEVERITY_CONFIG[guide.severity]?.color ?? colors.primary;
  if (guide.iconFamily === "FontAwesome5") {
    return <FontAwesome5 name={guide.icon as any} size={28} color={sevColor} />;
  }
  return <MaterialCommunityIcons name={guide.icon as any} size={28} color={sevColor} />;
}

export default function GuidesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const categories = ["All", ...Array.from(new Set(GUIDES.map(g => g.category)))];
  const filtered = selectedCategory === "All" ? GUIDES : GUIDES.filter(g => g.category === selectedCategory);

  const renderGuide = ({ item }: { item: EmergencyGuide }) => {
    const sevConfig = SEVERITY_CONFIG[item.severity];
    return (
      <TouchableOpacity
        style={[styles.guideCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => router.push(`/guide/${item.id}` as any)}
        activeOpacity={0.8}
      >
        <View style={[styles.guideIconBg, { backgroundColor: (sevConfig?.color ?? colors.primary) + "15" }]}>
          <GuideIcon guide={item} />
        </View>
        <View style={styles.guideContent}>
          <Text style={[styles.guideTitle, { color: colors.foreground }]}>{item.title}</Text>
          <Text style={[styles.guideSummary, { color: colors.mutedForeground }]} numberOfLines={2}>{item.summary}</Text>
          <View style={styles.guideMeta}>
            <View style={[styles.severityBadge, { backgroundColor: (sevConfig?.color ?? colors.primary) + "20" }]}>
              <Text style={[styles.severityText, { color: sevConfig?.color ?? colors.primary }]}>{sevConfig?.label}</Text>
            </View>
            <Text style={[styles.stepsCount, { color: colors.mutedForeground }]}>{item.steps.length} steps</Text>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.mutedForeground} />
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={filtered}
      keyExtractor={item => item.id}
      renderItem={renderGuide}
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={() => (
        <View style={styles.listHeader}>
          <Text style={[styles.title, { color: colors.foreground }]}>Emergency Guides</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Voice-guided first aid instructions</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories}
            keyExtractor={c => c}
            style={styles.categoryScroll}
            contentContainerStyle={styles.categoryRow}
            renderItem={({ item: cat }) => (
              <TouchableOpacity
                style={[styles.catChip, { backgroundColor: selectedCategory === cat ? colors.primary : colors.card, borderColor: selectedCategory === cat ? colors.primary : colors.border }]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.catChipText, { color: selectedCategory === cat ? "#FFFFFF" : colors.mutedForeground }]}>{cat}</Text>
              </TouchableOpacity>
            )}
          />
          <View style={[styles.alertBanner, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}>
            <MaterialCommunityIcons name="information" size={18} color={colors.primary} />
            <Text style={[styles.alertText, { color: colors.foreground }]}>
              In an emergency, always call 112 first. These guides supplement — not replace — professional care.
            </Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 10 },
  listHeader: { gap: 12, marginBottom: 4 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular" },
  categoryScroll: { marginHorizontal: -16 },
  categoryRow: { paddingHorizontal: 16, gap: 8 },
  catChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  catChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  alertBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  alertText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  guideCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  guideIconBg: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  guideContent: { flex: 1, gap: 4 },
  guideTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  guideSummary: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },
  guideMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  severityText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  stepsCount: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
