import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome5 } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Animated, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { GUIDES, EmergencyGuide } from "@/constants/guides";
import { useColors } from "@/hooks/useColors";

const SEVERITY_CONFIG = {
  critical: { label: "Critical", color: "#FF3B30" },
  high: { label: "High Priority", color: "#FF9500" },
  moderate: { label: "Moderate", color: "#FFD60A" },
};

function GuideIcon({ guide, size = 36 }: { guide: EmergencyGuide; size?: number }) {
  const sevColor = SEVERITY_CONFIG[guide.severity]?.color ?? "#FF3B30";
  if (guide.iconFamily === "FontAwesome5") {
    return <FontAwesome5 name={guide.icon as any} size={size} color={sevColor} />;
  }
  return <MaterialCommunityIcons name={guide.icon as any} size={size} color={sevColor} />;
}

export default function GuideDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const guide = GUIDES.find(g => g.id === id);
  if (!guide) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>Guide not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const sevConfig = SEVERITY_CONFIG[guide.severity];

  const toggleVoice = async () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      await Speech.speak(guide.voiceText, {
        language: "en",
        rate: 0.85,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };

  const toggleStep = (stepNum: number) => {
    setCompletedSteps(prev => {
      const next = new Set(prev);
      if (next.has(stepNum)) next.delete(stepNum);
      else next.add(stepNum);
      return next;
    });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: 60 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.card }]} onPress={() => { Speech.stop(); router.back(); }}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.voiceBtn, { backgroundColor: isSpeaking ? colors.primary + "30" : colors.card, borderColor: isSpeaking ? colors.primary : colors.border }]}
          onPress={toggleVoice}
        >
          <MaterialCommunityIcons name={isSpeaking ? "volume-high" : "volume-medium-outline"} size={20} color={isSpeaking ? colors.primary : colors.foreground} />
          <Text style={[styles.voiceBtnText, { color: isSpeaking ? colors.primary : colors.foreground }]}>
            {isSpeaking ? "Stop" : "Read Aloud"}
          </Text>
        </TouchableOpacity>
      </View>

      <GlassCard elevated style={styles.titleCard}>
        <View style={[styles.guideIconBg, { backgroundColor: (sevConfig?.color ?? colors.primary) + "15" }]}>
          <GuideIcon guide={guide} size={40} />
        </View>
        <Text style={[styles.guideTitle, { color: colors.foreground }]}>{guide.title}</Text>
        <View style={styles.guideMeta}>
          <View style={[styles.severityBadge, { backgroundColor: (sevConfig?.color ?? colors.primary) + "20" }]}>
            <Text style={[styles.severityText, { color: sevConfig?.color ?? colors.primary }]}>{sevConfig?.label ?? "Emergency"}</Text>
          </View>
          <Text style={[styles.categoryText, { color: colors.mutedForeground }]}>{guide.category}</Text>
          <Text style={[styles.stepsCount, { color: colors.mutedForeground }]}>{guide.steps.length} steps</Text>
        </View>
        <Text style={[styles.summary, { color: colors.mutedForeground }]}>{guide.summary}</Text>
      </GlassCard>

      <View style={styles.callBanner}>
        <MaterialCommunityIcons name="phone-alert" size={18} color={colors.primary} />
        <Text style={[styles.callText, { color: colors.foreground }]}>Always call <Text style={{ color: colors.primary, fontFamily: "Inter_700Bold" }}>112</Text> first for emergencies</Text>
      </View>

      <Text style={[styles.stepsHeader, { color: colors.mutedForeground }]}>STEP-BY-STEP GUIDE</Text>
      <Text style={[styles.progressText, { color: colors.accent }]}>
        {completedSteps.size}/{guide.steps.length} completed
      </Text>

      {guide.steps.map(step => {
        const done = completedSteps.has(step.step);
        return (
          <TouchableOpacity key={step.step} onPress={() => toggleStep(step.step)} activeOpacity={0.8}>
            <GlassCard style={[styles.stepCard, done && { opacity: 0.7 }]}>
              <View style={[styles.stepNumber, { backgroundColor: done ? colors.accent : colors.primary + "20", borderColor: done ? colors.accent : colors.primary + "40" }]}>
                {done
                  ? <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
                  : <Text style={[styles.stepNumText, { color: colors.primary }]}>{step.step}</Text>
                }
              </View>
              <View style={styles.stepContent}>
                <Text style={[styles.stepTitle, { color: done ? colors.mutedForeground : colors.foreground }]}>{step.title}</Text>
                <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>{step.description}</Text>
              </View>
            </GlassCard>
          </TouchableOpacity>
        );
      })}

      {completedSteps.size === guide.steps.length && (
        <GlassCard elevated style={styles.doneCard}>
          <MaterialCommunityIcons name="check-decagram" size={32} color={colors.accent} />
          <Text style={[styles.doneTitle, { color: colors.foreground }]}>All steps completed</Text>
          <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>Continue monitoring until professional help arrives</Text>
        </GlassCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFoundText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  backLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  voiceBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  voiceBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  titleCard: { alignItems: "center", gap: 8, paddingVertical: 24 },
  guideIconBg: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  guideTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  guideMeta: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  severityBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  severityText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  categoryText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  stepsCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  summary: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  callBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FF3B3015", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#FF3B3030" },
  callText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  stepsHeader: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.5 },
  progressText: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: -6 },
  stepCard: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  stepNumber: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", borderWidth: 1, flexShrink: 0, marginTop: 2 },
  stepNumText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  stepContent: { flex: 1, gap: 4 },
  stepTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  stepDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  doneCard: { alignItems: "center", gap: 8, paddingVertical: 24 },
  doneTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  doneSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
