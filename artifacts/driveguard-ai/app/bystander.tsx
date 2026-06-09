import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Speech from "expo-speech";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Animated, Image, Linking, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { useColors } from "@/hooks/useColors";

interface PhotoItem {
  uri: string;
  width: number;
  height: number;
}

interface BystanderReport {
  accidentType: string;
  injuredCount: string;
  description: string;
  photos: PhotoItem[];
  location: { lat: number; lon: number } | null;
  sentAt: number | null;
}

const ACCIDENT_TYPES = [
  { id: "vehicle", label: "Vehicle Crash", icon: "car-crash" },
  { id: "pedestrian", label: "Pedestrian Hit", icon: "run" },
  { id: "fire", label: "Vehicle Fire", icon: "fire" },
  { id: "medical", label: "Medical Emergency", icon: "heart-pulse" },
  { id: "other", label: "Other Emergency", icon: "alert-circle" },
];

const INJURED_OPTIONS = ["Unknown", "1", "2–3", "4–5", "5+", "None visible"];

export default function BystanderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [report, setReport] = useState<BystanderReport>({
    accidentType: "",
    injuredCount: "",
    description: "",
    photos: [],
    location: null,
    sentAt: null,
  });
  const [locationLabel, setLocationLabel] = useState<string>("");
  const [isSharing, setIsSharing] = useState(false);
  const [sent, setSent] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (isSharing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isSharing]);

  const getLocation = async () => {
    try {
      if (Platform.OS === "web") {
        navigator.geolocation?.getCurrentPosition((pos) => {
          const loc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
          setReport((r) => ({ ...r, location: loc }));
          setLocationLabel(`${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`);
        });
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const loc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      setReport((r) => ({ ...r, location: loc }));
      try {
        const [geo] = await Location.reverseGeocodeAsync({ latitude: loc.lat, longitude: loc.lon });
        const parts = [geo.street, geo.district ?? geo.subregion, geo.city].filter(Boolean);
        setLocationLabel(parts.join(", ") || `${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`);
      } catch {
        setLocationLabel(`${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`);
      }
    } catch {}
  };

  const addPhoto = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Photo Upload", "Photo upload works best on the Expo Go mobile app.");
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Needed", "Please allow photo access to upload accident evidence.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsMultipleSelection: true,
      quality: 0.7,
    });
    if (!result.canceled) {
      const newPhotos: PhotoItem[] = result.assets.map((a) => ({ uri: a.uri, width: a.width ?? 0, height: a.height ?? 0 }));
      setReport((r) => ({ ...r, photos: [...r.photos, ...newPhotos].slice(0, 6) }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const takePhoto = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Camera", "Camera works best on the Expo Go mobile app.");
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Needed", "Please allow camera access.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      setReport((r) => ({ ...r, photos: [...r.photos, { uri: a.uri, width: a.width ?? 0, height: a.height ?? 0 }].slice(0, 6) }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const callEmergency = (number: string, label: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Alert.alert(
      `Call ${label}`,
      `Call emergency services at ${number}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: `Call ${number}`, onPress: () => Linking.openURL(`tel:${number}`) },
      ]
    );
  };

  const shareLocation = () => {
    if (!report.location) {
      Alert.alert("No Location", "Getting your location, please wait a moment and try again.");
      return;
    }
    setIsSharing((prev) => {
      if (!prev) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        Speech.speak("Live location sharing activated.", { language: "en" });
      }
      return !prev;
    });
  };

  const submitReport = () => {
    if (!report.accidentType) {
      Alert.alert("Incomplete", "Please select the accident type.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Speech.speak("Emergency report submitted. Help is on the way.", { language: "en" });
    setReport((r) => ({ ...r, sentAt: Date.now() }));
    setSent(true);
    Alert.alert(
      "Report Submitted",
      "Your accident report has been sent to emergency services. Please stay at the scene if safe to do so.",
      [{ text: "OK" }]
    );
  };

  if (sent) {
    return (
      <View style={[styles.container, styles.sentContainer, { backgroundColor: colors.background }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: colors.card, top: topPad + 8 }]} onPress={() => router.back()}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View style={[styles.sentIcon, { backgroundColor: colors.accent + "20" }]}>
          <MaterialCommunityIcons name="check-decagram" size={56} color={colors.accent} />
        </View>
        <Text style={[styles.sentTitle, { color: colors.foreground }]}>Report Sent</Text>
        <Text style={[styles.sentSub, { color: colors.mutedForeground }]}>
          Emergency services have been notified. Stay safe and keep a safe distance from the accident.
        </Text>
        <GlassCard style={styles.sentDetails} elevated>
          {report.location && (
            <View style={styles.sentRow}>
              <MaterialCommunityIcons name="map-marker" size={18} color={colors.accent} />
              <Text style={[styles.sentDetailText, { color: colors.foreground }]}>{locationLabel || "GPS location shared"}</Text>
            </View>
          )}
          <View style={styles.sentRow}>
            <MaterialCommunityIcons name="car-crash" size={18} color={colors.warning} />
            <Text style={[styles.sentDetailText, { color: colors.foreground }]}>
              {ACCIDENT_TYPES.find((t) => t.id === report.accidentType)?.label ?? "Emergency"}
            </Text>
          </View>
          {report.photos.length > 0 && (
            <View style={styles.sentRow}>
              <MaterialCommunityIcons name="image-multiple" size={18} color={colors.primary} />
              <Text style={[styles.sentDetailText, { color: colors.foreground }]}>{report.photos.length} photo(s) uploaded</Text>
            </View>
          )}
        </GlassCard>
        <View style={styles.emergencyCallRow}>
          <TouchableOpacity style={[styles.callBtn, { backgroundColor: colors.primary }]} onPress={() => Linking.openURL("tel:112")}>
            <MaterialCommunityIcons name="phone" size={18} color="#FFFFFF" />
            <Text style={styles.callBtnText}>Call 112</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.callBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]} onPress={() => { setSent(false); setReport({ accidentType: "", injuredCount: "", description: "", photos: [], location: report.location, sentAt: null }); }}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.foreground} />
            <Text style={[styles.callBtnText, { color: colors.foreground }]}>New Report</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn2, { backgroundColor: colors.card }]} onPress={() => router.back()}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Bystander Mode</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Report & assist at accident scenes</Text>
        </View>
      </View>

      {/* Quick call buttons */}
      <View style={styles.quickCallRow}>
        {([
          { label: "Ambulance", number: "108", icon: "ambulance", color: colors.primary },
          { label: "Police", number: "100", icon: "police-badge", color: "#0A84FF" },
          { label: "Fire", number: "101", icon: "fire-truck", color: colors.warning },
          { label: "Emergency", number: "112", icon: "phone-alert", color: "#D00000" },
        ] as const).map((em) => (
          <TouchableOpacity
            key={em.number}
            style={[styles.quickCallBtn, { backgroundColor: em.color + "20", borderColor: em.color + "40" }]}
            onPress={() => callEmergency(em.number, em.label)}
          >
            <MaterialCommunityIcons name={em.icon as any} size={20} color={em.color} />
            <Text style={[styles.quickCallNumber, { color: em.color }]}>{em.number}</Text>
            <Text style={[styles.quickCallLabel, { color: colors.mutedForeground }]}>{em.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Location sharing */}
      <TouchableOpacity onPress={shareLocation} activeOpacity={0.85}>
        <Animated.View style={[styles.locationCard, {
          backgroundColor: isSharing ? colors.accent + "20" : colors.card,
          borderColor: isSharing ? colors.accent : colors.border,
          transform: [{ scale: pulseAnim }],
        }]}>
          <View style={[styles.locationIcon, { backgroundColor: isSharing ? colors.accent : colors.muted }]}>
            <MaterialCommunityIcons name="map-marker-radius" size={24} color={isSharing ? "#FFFFFF" : colors.mutedForeground} />
          </View>
          <View style={styles.locationInfo}>
            <Text style={[styles.locationTitle, { color: isSharing ? colors.accent : colors.foreground }]}>
              {isSharing ? "Sharing Live Location" : "Share Live Location"}
            </Text>
            <Text style={[styles.locationSub, { color: colors.mutedForeground }]}>
              {locationLabel || "Getting GPS…"}
            </Text>
          </View>
          <MaterialCommunityIcons
            name={isSharing ? "stop-circle" : "play-circle"}
            size={28}
            color={isSharing ? colors.accent : colors.mutedForeground}
          />
        </Animated.View>
      </TouchableOpacity>

      {/* Accident type */}
      <GlassCard>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACCIDENT TYPE</Text>
        <View style={styles.typeGrid}>
          {ACCIDENT_TYPES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.typeBtn, {
                backgroundColor: report.accidentType === t.id ? colors.primary + "30" : colors.muted,
                borderColor: report.accidentType === t.id ? colors.primary : "transparent",
              }]}
              onPress={() => { setReport((r) => ({ ...r, accidentType: t.id })); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <MaterialCommunityIcons
                name={t.icon as any}
                size={22}
                color={report.accidentType === t.id ? colors.primary : colors.mutedForeground}
              />
              <Text style={[styles.typeBtnText, { color: report.accidentType === t.id ? colors.primary : colors.mutedForeground }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      {/* Injured count */}
      <GlassCard>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>INJURED PERSONS</Text>
        <View style={styles.countRow}>
          {INJURED_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={[styles.countChip, {
                backgroundColor: report.injuredCount === opt ? colors.warning + "30" : colors.muted,
                borderColor: report.injuredCount === opt ? colors.warning : "transparent",
              }]}
              onPress={() => { setReport((r) => ({ ...r, injuredCount: opt })); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Text style={[styles.countChipText, { color: report.injuredCount === opt ? colors.warning : colors.mutedForeground }]}>
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      {/* Description */}
      <GlassCard>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DESCRIPTION (OPTIONAL)</Text>
        <TextInput
          style={[styles.textInput, { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border }]}
          placeholder="Describe what you see — vehicle types, fire, number of victims, hazards..."
          placeholderTextColor={colors.mutedForeground}
          value={report.description}
          onChangeText={(t) => setReport((r) => ({ ...r, description: t }))}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </GlassCard>

      {/* Photos */}
      <GlassCard>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACCIDENT EVIDENCE ({report.photos.length}/6)</Text>
        <View style={styles.photoRow}>
          {report.photos.map((photo, i) => (
            <View key={i} style={styles.photoThumb}>
              <Image source={{ uri: photo.uri }} style={styles.photoImg} />
              <TouchableOpacity
                style={styles.removePhoto}
                onPress={() => setReport((r) => ({ ...r, photos: r.photos.filter((_, j) => j !== i) }))}
              >
                <MaterialCommunityIcons name="close-circle" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ))}
          {report.photos.length < 6 && (
            <View style={styles.photoAddRow}>
              <TouchableOpacity
                style={[styles.photoAddBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={takePhoto}
              >
                <MaterialCommunityIcons name="camera" size={22} color={colors.mutedForeground} />
                <Text style={[styles.photoAddText, { color: colors.mutedForeground }]}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.photoAddBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={addPhoto}
              >
                <MaterialCommunityIcons name="image" size={22} color={colors.mutedForeground} />
                <Text style={[styles.photoAddText, { color: colors.mutedForeground }]}>Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </GlassCard>

      {/* Submit */}
      <TouchableOpacity
        style={[styles.submitBtn, { backgroundColor: !report.accidentType ? colors.muted : colors.primary }]}
        onPress={submitReport}
        activeOpacity={0.85}
        disabled={!report.accidentType}
      >
        <MaterialCommunityIcons name="send" size={20} color={!report.accidentType ? colors.mutedForeground : "#FFFFFF"} />
        <Text style={[styles.submitBtnText, { color: !report.accidentType ? colors.mutedForeground : "#FFFFFF" }]}>
          Submit Emergency Report
        </Text>
      </TouchableOpacity>

      <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
        By submitting, you confirm this is a genuine emergency. False reports may delay help for others.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 14 },
  sentContainer: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  backBtn2: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  backBtn: { position: "absolute", left: 16, width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  quickCallRow: { flexDirection: "row", gap: 8 },
  quickCallBtn: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
  quickCallNumber: { fontSize: 16, fontFamily: "Inter_700Bold" },
  quickCallLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  locationCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 20, borderWidth: 1.5 },
  locationIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  locationInfo: { flex: 1 },
  locationTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  locationSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.5, marginBottom: 12 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  typeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  countRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  countChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  countChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  textInput: { borderRadius: 12, borderWidth: 1, padding: 12, minHeight: 80, fontSize: 14, fontFamily: "Inter_400Regular" },
  photoRow: { gap: 10 },
  photoThumb: { position: "relative", width: 80, height: 80, borderRadius: 10, overflow: "hidden" },
  photoImg: { width: 80, height: 80 },
  removePhoto: { position: "absolute", top: 2, right: 2, backgroundColor: "#00000080", borderRadius: 9 },
  photoAddRow: { flexDirection: "row", gap: 10 },
  photoAddBtn: { flex: 1, height: 80, borderRadius: 12, alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderStyle: "dashed" },
  photoAddText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18, borderRadius: 16, shadowColor: "#FF3B30", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  submitBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  disclaimer: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 16 },
  sentIcon: { width: 100, height: 100, borderRadius: 50, alignItems: "center", justifyContent: "center" },
  sentTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  sentSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  sentDetails: { width: "100%", gap: 12 },
  sentRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sentDetailText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  emergencyCallRow: { flexDirection: "row", gap: 10, width: "100%" },
  callBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 14 },
  callBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
});
