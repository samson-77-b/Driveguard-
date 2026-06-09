import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { useApp } from "@/context/AppContext";
import type { Contact } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function ContactRow({ contact, onDelete }: { contact: Contact; onDelete: () => void }) {
  const colors = useColors();
  return (
    <View style={[styles.contactRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.contactAvatar, { backgroundColor: colors.muted }]}>
        <Text style={[styles.contactInitial, { color: colors.foreground }]}>{contact.name[0]?.toUpperCase()}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={[styles.contactName, { color: colors.foreground }]}>{contact.name}</Text>
        <Text style={[styles.contactDetail, { color: colors.mutedForeground }]}>{contact.phone} · {contact.relation}</Text>
      </View>
      <TouchableOpacity onPress={onDelete}>
        <MaterialCommunityIcons name="close-circle-outline" size={20} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );
}

function AddContactModal({ visible, onClose, onAdd }: { visible: boolean; onClose: () => void; onAdd: (name: string, phone: string, relation: string) => void }) {
  const colors = useColors();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("Family");
  if (!visible) return null;
  return (
    <View style={[styles.modalOverlay, { backgroundColor: "#000000CC" }]}>
      <View style={[styles.addModal, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add Emergency Contact</Text>
        {[
          { label: "Name", value: name, setter: setName, placeholder: "Contact name" },
          { label: "Phone", value: phone, setter: setPhone, placeholder: "+91 XXXXX XXXXX" },
          { label: "Relation", value: relation, setter: setRelation, placeholder: "Family / Friend" },
        ].map(field => (
          <View key={field.label}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{field.label}</Text>
            <View style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border }]}>
              <Text style={[styles.textInputText, { color: name ? colors.foreground : colors.mutedForeground }]}
                onPress={() => {
                  Alert.prompt ? Alert.prompt(field.label, "", (val) => field.setter(val ?? ""), "plain-text", field.value) :
                    Alert.alert(field.label, "", [{ text: "OK" }]);
                }}
              >
                {field.value || field.placeholder}
              </Text>
            </View>
          </View>
        ))}
        <View style={styles.modalActions}>
          <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.muted }]} onPress={onClose}>
            <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={() => {
            if (name && phone) { onAdd(name, phone, relation || "Contact"); onClose(); }
          }}>
            <Text style={[styles.modalBtnText, { color: "#FFFFFF" }]}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function SliderRow({ label, value, min, max, step, onChange, unit }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; unit: string;
}) {
  const colors = useColors();
  const steps = Math.round((max - min) / step);
  const pct = (value - min) / (max - min);
  return (
    <View style={styles.sliderContainer}>
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderLabel, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.sliderValue, { color: colors.primary }]}>{value} {unit}</Text>
      </View>
      <View style={[styles.sliderTrack, { backgroundColor: colors.muted }]}>
        <View style={[styles.sliderFill, { backgroundColor: colors.primary, width: `${pct * 100}%` as any }]} />
      </View>
      <View style={styles.sliderSteps}>
        {Array.from({ length: steps + 1 }).map((_, i) => {
          const v = min + i * step;
          return (
            <TouchableOpacity key={i} style={styles.sliderStep} onPress={() => { onChange(v); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
              <View style={[styles.sliderDot, { backgroundColor: v <= value ? colors.primary : colors.border }]} />
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.sliderLabels}>
        <Text style={[styles.sliderMin, { color: colors.mutedForeground }]}>{min} {unit}</Text>
        <Text style={[styles.sliderMin, { color: colors.mutedForeground }]}>{max} {unit}</Text>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { contacts, settings, updateSettings, addContact, removeContact } = useApp();
  const [showAddContact, setShowAddContact] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const languages = [
    { code: "en" as const, label: "English" },
    { code: "hi" as const, label: "हिंदी" },
    { code: "te" as const, label: "తెలుగు" },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: 60 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <GlassCard elevated>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>DETECTION</Text>
        <SliderRow
          label="Sensitivity Threshold"
          value={settings.sensitivity}
          min={5} max={30} step={5}
          onChange={v => updateSettings({ sensitivity: v })}
          unit="m/s²"
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SliderRow
          label="Alert Countdown"
          value={settings.countdownSeconds}
          min={5} max={30} step={5}
          onChange={v => updateSettings({ countdownSeconds: v })}
          unit="sec"
        />
      </GlassCard>

      <GlassCard elevated>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>EMERGENCY CONTACTS</Text>
        {contacts.map(c => (
          <ContactRow key={c.id} contact={c} onDelete={() => removeContact(c.id)} />
        ))}
        {contacts.length === 0 && (
          <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>No contacts added. Add contacts to notify during emergencies.</Text>
        )}
        <TouchableOpacity style={[styles.addBtn, { borderColor: colors.border }]} onPress={() => setShowAddContact(true)}>
          <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
          <Text style={[styles.addBtnText, { color: colors.primary }]}>Add Contact</Text>
        </TouchableOpacity>
      </GlassCard>

      <GlassCard elevated>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>LANGUAGE</Text>
        <View style={styles.langRow}>
          {languages.map(lang => (
            <TouchableOpacity
              key={lang.code}
              style={[styles.langChip, {
                backgroundColor: settings.language === lang.code ? colors.primary : colors.muted,
                borderColor: settings.language === lang.code ? colors.primary : colors.border,
              }]}
              onPress={() => { updateSettings({ language: lang.code }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Text style={[styles.langText, { color: settings.language === lang.code ? "#FFFFFF" : colors.mutedForeground }]}>{lang.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      <GlassCard elevated>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>VOICE GUIDANCE</Text>
        <TouchableOpacity
          style={[styles.toggleRow]}
          onPress={() => { updateSettings({ voiceGuidance: !settings.voiceGuidance }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
        >
          <View>
            <Text style={[styles.toggleLabel, { color: colors.foreground }]}>Voice Announcements</Text>
            <Text style={[styles.toggleSub, { color: colors.mutedForeground }]}>Spoken emergency alerts and guidance</Text>
          </View>
          <View style={[styles.toggle, { backgroundColor: settings.voiceGuidance ? colors.accent + "30" : colors.muted }]}>
            <View style={[styles.toggleThumb, { backgroundColor: settings.voiceGuidance ? colors.accent : colors.mutedForeground, marginLeft: settings.voiceGuidance ? 22 : 2 }]} />
          </View>
        </TouchableOpacity>
      </GlassCard>

      <GlassCard>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>ABOUT</Text>
        {[
          { label: "Version", value: "1.0.0" },
          { label: "Build", value: "Production" },
          { label: "Emergency Line", value: "112" },
        ].map(row => (
          <View key={row.label} style={[styles.aboutRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.aboutLabel, { color: colors.foreground }]}>{row.label}</Text>
            <Text style={[styles.aboutValue, { color: colors.mutedForeground }]}>{row.value}</Text>
          </View>
        ))}
      </GlassCard>

      {showAddContact && (
        <AddContactModal
          visible={showAddContact}
          onClose={() => setShowAddContact(false)}
          onAdd={(name, phone, relation) => addContact({ name, phone, relation })}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 14 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  title: { fontSize: 20, fontFamily: "Inter_700Bold" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.5, marginBottom: 14 },
  divider: { height: 1, marginVertical: 16 },
  sliderContainer: { gap: 8 },
  sliderHeader: { flexDirection: "row", justifyContent: "space-between" },
  sliderLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  sliderValue: { fontSize: 14, fontFamily: "Inter_700Bold" },
  sliderTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  sliderFill: { height: "100%", borderRadius: 3 },
  sliderSteps: { flexDirection: "row", justifyContent: "space-between", marginTop: -2 },
  sliderStep: { alignItems: "center" },
  sliderDot: { width: 12, height: 12, borderRadius: 6 },
  sliderLabels: { flexDirection: "row", justifyContent: "space-between" },
  sliderMin: { fontSize: 11, fontFamily: "Inter_400Regular" },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  contactAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  contactInitial: { fontSize: 16, fontFamily: "Inter_700Bold" },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  contactDetail: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  emptyHint: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 12 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", justifyContent: "center", marginTop: 4 },
  addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  langRow: { flexDirection: "row", gap: 10 },
  langChip: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  langText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  toggleLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  toggleSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  toggle: { width: 46, height: 26, borderRadius: 13, justifyContent: "center", paddingVertical: 2 },
  toggleThumb: { width: 22, height: 22, borderRadius: 11 },
  aboutRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1 },
  aboutLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  aboutValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  modalOverlay: { position: "absolute", top: -200, left: -16, right: -16, bottom: -60, alignItems: "center", justifyContent: "center" },
  addModal: { width: "90%", borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 4 },
  textInput: { borderRadius: 10, borderWidth: 1, padding: 12 },
  textInputText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  modalBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
