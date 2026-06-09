import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface NearbyPlace {
  id: string;
  name: string;
  type: "hospital" | "police" | "fire" | "pharmacy";
  distance: number;
  address: string;
  lat: number;
  lon: number;
  phone?: string;
}

type Category = "all" | "hospital" | "police" | "fire" | "pharmacy";

const MOCK_PLACES: NearbyPlace[] = [
  { id: "1", name: "City General Hospital", type: "hospital", distance: 1.2, address: "Main Road, City Center", lat: 0, lon: 0, phone: "18001234567" },
  { id: "2", name: "Apollo Clinic", type: "hospital", distance: 2.4, address: "Park Street, Downtown", lat: 0, lon: 0, phone: "18001234568" },
  { id: "3", name: "Central Police Station", type: "police", distance: 0.8, address: "MG Road, City Center", lat: 0, lon: 0, phone: "100" },
  { id: "4", name: "Traffic Police HQ", type: "police", distance: 3.1, address: "Ring Road, Outer Zone", lat: 0, lon: 0, phone: "100" },
  { id: "5", name: "Fire & Rescue Station", type: "fire", distance: 1.7, address: "Industrial Area, North Zone", lat: 0, lon: 0, phone: "101" },
  { id: "6", name: "MedPlus Pharmacy", type: "pharmacy", distance: 0.3, address: "Near Bus Stand, Market Area", lat: 0, lon: 0, phone: "18001234569" },
];

const CATEGORY_CONFIG = {
  hospital: { icon: "hospital-building" as const, label: "Hospital", color: "#FF3B30" },
  police: { icon: "police-badge" as const, label: "Police", color: "#0A84FF" },
  fire: { icon: "fire-truck" as const, label: "Fire", color: "#FF9500" },
  pharmacy: { icon: "pharmacy" as const, label: "Pharmacy", color: "#30D158" },
};

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function NearbyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { location } = useApp();
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Category>("all");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    fetchNearby();
  }, [location]);

  const fetchNearby = async () => {
    setLoading(true);
    try {
      if (location && Platform.OS !== "web") {
        const { latitude, longitude } = location;
        const query = `[out:json][timeout:15];(node["amenity"~"hospital|police|fire_station|pharmacy"](around:5000,${latitude},${longitude}););out center;`;
        const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (data.elements?.length > 0) {
          const fetched: NearbyPlace[] = data.elements
            .filter((el: any) => el.tags?.name)
            .slice(0, 20)
            .map((el: any) => {
              const lat = el.lat ?? el.center?.lat ?? 0;
              const lon = el.lon ?? el.center?.lon ?? 0;
              const amenity = el.tags.amenity;
              const type: NearbyPlace["type"] = amenity === "hospital" || amenity === "clinic" ? "hospital" :
                amenity === "police" ? "police" :
                amenity === "fire_station" ? "fire" : "pharmacy";
              return {
                id: el.id.toString(),
                name: el.tags.name,
                type,
                distance: haversine(latitude, longitude, lat, lon),
                address: [el.tags["addr:street"], el.tags["addr:city"]].filter(Boolean).join(", ") || "Nearby",
                lat, lon,
                phone: el.tags.phone,
              };
            })
            .sort((a: NearbyPlace, b: NearbyPlace) => a.distance - b.distance);
          setPlaces(fetched);
          setLoading(false);
          return;
        }
      }
      await new Promise(r => setTimeout(r, 600));
      setPlaces(MOCK_PLACES);
    } catch {
      setPlaces(MOCK_PLACES);
    } finally {
      setLoading(false);
    }
  };

  const filtered = selected === "all" ? places : places.filter(p => p.type === selected);

  const openMaps = (p: NearbyPlace) => {
    const url = Platform.OS === "ios"
      ? `maps:?q=${p.name}&ll=${p.lat},${p.lon}`
      : `geo:${p.lat},${p.lon}?q=${encodeURIComponent(p.name)}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://maps.google.com/?q=${p.lat},${p.lon}`);
    });
  };

  const callPlace = (p: NearbyPlace) => {
    if (p.phone) Linking.openURL(`tel:${p.phone}`);
  };

  const categories: { key: Category; label: string; icon: any }[] = [
    { key: "all", label: "All", icon: "map-marker-multiple" },
    { key: "hospital", label: "Hospital", icon: "hospital-building" },
    { key: "police", label: "Police", icon: "police-badge" },
    { key: "fire", label: "Fire", icon: "fire-truck" },
    { key: "pharmacy", label: "Pharmacy", icon: "pharmacy" },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>Nearby Services</Text>
        <TouchableOpacity onPress={fetchNearby}>
          <MaterialCommunityIcons name="refresh" size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      {location ? (
        <Text style={[styles.locationInfo, { color: colors.accent }]}>
          GPS: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
        </Text>
      ) : (
        <Text style={[styles.locationInfo, { color: colors.warning }]}>Enable monitoring for accurate results</Text>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        {categories.map(cat => (
          <TouchableOpacity
            key={cat.key}
            style={[styles.filterChip, { backgroundColor: selected === cat.key ? colors.primary : colors.card, borderColor: selected === cat.key ? colors.primary : colors.border }]}
            onPress={() => setSelected(cat.key)}
          >
            <MaterialCommunityIcons name={cat.icon} size={14} color={selected === cat.key ? "#FFFFFF" : colors.mutedForeground} />
            <Text style={[styles.filterChipText, { color: selected === cat.key ? "#FFFFFF" : colors.mutedForeground }]}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Finding nearby services…</Text>
        </View>
      ) : filtered.length === 0 ? (
        <GlassCard style={styles.emptyCard}>
          <MaterialCommunityIcons name="map-marker-off" size={36} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No results found nearby</Text>
        </GlassCard>
      ) : (
        filtered.map(place => {
          const config = CATEGORY_CONFIG[place.type];
          const etaMin = Math.round((place.distance / 30) * 60);
          return (
            <GlassCard key={place.id} style={styles.placeCard}>
              <View style={styles.placeHeader}>
                <View style={[styles.placeIcon, { backgroundColor: config.color + "20" }]}>
                  <MaterialCommunityIcons name={config.icon} size={22} color={config.color} />
                </View>
                <View style={styles.placeInfo}>
                  <Text style={[styles.placeName, { color: colors.foreground }]} numberOfLines={1}>{place.name}</Text>
                  <Text style={[styles.placeAddress, { color: colors.mutedForeground }]} numberOfLines={1}>{place.address}</Text>
                </View>
              </View>
              <View style={styles.placeStats}>
                <View style={styles.placeStat}>
                  <MaterialCommunityIcons name="map-marker" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.placeStatText, { color: colors.foreground }]}>{place.distance.toFixed(1)} km</Text>
                </View>
                <View style={styles.placeStat}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.placeStatText, { color: colors.foreground }]}>{etaMin} min ETA</Text>
                </View>
                <View style={styles.placeActions}>
                  {place.phone && (
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.accent + "20" }]} onPress={() => callPlace(place)}>
                      <MaterialCommunityIcons name="phone" size={16} color={colors.accent} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary + "20" }]} onPress={() => openMaps(place)}>
                    <MaterialCommunityIcons name="directions" size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </GlassCard>
          );
        })
      )}

      <GlassCard style={styles.emergencyCard} elevated>
        <Text style={[styles.emergencyTitle, { color: colors.foreground }]}>Emergency Numbers</Text>
        {[
          { label: "Police", number: "100", icon: "police-badge", color: "#0A84FF" },
          { label: "Fire", number: "101", icon: "fire-truck", color: "#FF9500" },
          { label: "Ambulance", number: "108", icon: "ambulance", color: colors.primary },
          { label: "Emergency", number: "112", icon: "phone-alert", color: "#D00000" },
        ].map(em => (
          <TouchableOpacity key={em.number} style={styles.emergencyRow} onPress={() => Linking.openURL(`tel:${em.number}`)}>
            <View style={[styles.emIcon, { backgroundColor: em.color + "20" }]}>
              <MaterialCommunityIcons name={em.icon as any} size={18} color={em.color} />
            </View>
            <Text style={[styles.emLabel, { color: colors.foreground }]}>{em.label}</Text>
            <Text style={[styles.emNumber, { color: em.color }]}>{em.number}</Text>
            <MaterialCommunityIcons name="phone" size={16} color={em.color} />
          </TouchableOpacity>
        ))}
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 2 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  locationInfo: { fontSize: 12, fontFamily: "Inter_400Regular" },
  filterScroll: { marginHorizontal: -16 },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  filterChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  filterChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  loadingContainer: { alignItems: "center", paddingVertical: 40, gap: 12 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  emptyCard: { alignItems: "center", gap: 12, paddingVertical: 32 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  placeCard: { gap: 10 },
  placeHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  placeIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  placeInfo: { flex: 1 },
  placeName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  placeAddress: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  placeStats: { flexDirection: "row", alignItems: "center", gap: 12 },
  placeStat: { flexDirection: "row", alignItems: "center", gap: 4 },
  placeStatText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  placeActions: { flexDirection: "row", gap: 8, marginLeft: "auto" },
  actionBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  emergencyCard: { gap: 12 },
  emergencyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emergencyRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  emIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  emLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  emNumber: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
