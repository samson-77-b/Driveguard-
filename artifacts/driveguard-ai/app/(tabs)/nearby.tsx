import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Linking, Platform, ScrollView,
  StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "@/components/GlassCard";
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

const CATEGORY_CONFIG = {
  hospital: { icon: "hospital-building" as const, label: "Hospital", color: "#FF3B30" },
  police: { icon: "police-badge" as const, label: "Police", color: "#0A84FF" },
  fire: { icon: "fire-truck" as const, label: "Fire", color: "#FF9500" },
  pharmacy: { icon: "pharmacy" as const, label: "Pharmacy", color: "#30D158" },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchOverpass(lat: number, lon: number, radiusM: number): Promise<NearbyPlace[]> {
  const query = `[out:json][timeout:20];(
    node["amenity"="hospital"](around:${radiusM},${lat},${lon});
    node["amenity"="clinic"](around:${radiusM},${lat},${lon});
    node["amenity"="police"](around:${radiusM},${lat},${lon});
    node["amenity"="fire_station"](around:${radiusM},${lat},${lon});
    node["amenity"="pharmacy"](around:${radiusM},${lat},${lon});
    way["amenity"="hospital"](around:${radiusM},${lat},${lon});
    way["amenity"="police"](around:${radiusM},${lat},${lon});
  );out center;`;
  const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error("Overpass API error");
  const data = await res.json();
  if (!data.elements?.length) return [];
  return (data.elements as any[])
    .filter((el) => el.tags?.name)
    .map((el) => {
      const elLat: number = el.lat ?? el.center?.lat ?? lat;
      const elLon: number = el.lon ?? el.center?.lon ?? lon;
      const amenity: string = el.tags.amenity ?? "";
      const type: NearbyPlace["type"] =
        amenity === "hospital" || amenity === "clinic" ? "hospital" :
        amenity === "police" ? "police" :
        amenity === "fire_station" ? "fire" : "pharmacy";
      const street = el.tags["addr:street"] ?? "";
      const city = el.tags["addr:city"] ?? "";
      const address = [street, city].filter(Boolean).join(", ") || "See on map";
      return {
        id: String(el.id),
        name: el.tags.name as string,
        type,
        distance: haversineKm(lat, lon, elLat, elLon),
        address,
        lat: elLat,
        lon: elLon,
        phone: el.tags.phone ?? el.tags["contact:phone"],
      } satisfies NearbyPlace;
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 25);
}

export default function NearbyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [selected, setSelected] = useState<Category>("all");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const requestAndFetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let lat: number;
      let lon: number;

      if (Platform.OS === "web") {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 })
        );
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setError("Location permission denied. Please enable location access in Settings to find nearby services.");
          setLoading(false);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
      }

      setLocationCoords({ lat, lon });

      // Try with 5 km radius, expand to 10 km if sparse
      let results = await fetchOverpass(lat, lon, 5000);
      if (results.length < 4) {
        results = await fetchOverpass(lat, lon, 10000);
      }

      if (results.length === 0) {
        setError("No services found within 10 km of your location.");
      } else {
        setPlaces(results);
      }
    } catch (err: any) {
      setError("Could not load nearby services. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    requestAndFetch();
  }, [requestAndFetch]);

  const filtered = selected === "all" ? places : places.filter((p) => p.type === selected);

  const openMaps = (p: NearbyPlace) => {
    const url =
      Platform.OS === "ios"
        ? `maps:?q=${encodeURIComponent(p.name)}&ll=${p.lat},${p.lon}`
        : `geo:${p.lat},${p.lon}?q=${encodeURIComponent(p.name)}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/?q=${p.lat},${p.lon}`)
    );
  };

  const callPlace = (p: NearbyPlace) => {
    if (p.phone) Linking.openURL(`tel:${p.phone.replace(/\s/g, "")}`);
  };

  const categories: { key: Category; label: string; icon: keyof typeof CATEGORY_CONFIG | "map-marker-multiple" }[] = [
    { key: "all", label: "All", icon: "map-marker-multiple" },
    { key: "hospital", label: "Hospital", icon: "hospital" },
    { key: "police", label: "Police", icon: "police" },
    { key: "fire", label: "Fire", icon: "fire" },
    { key: "pharmacy", label: "Pharmacy", icon: "pharmacy" },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 8, paddingBottom: Platform.OS === "web" ? 120 : 100 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Nearby Services</Text>
          {locationCoords ? (
            <Text style={[styles.locationInfo, { color: colors.accent }]}>
              GPS: {locationCoords.lat.toFixed(4)}, {locationCoords.lon.toFixed(4)}
            </Text>
          ) : (
            <Text style={[styles.locationInfo, { color: colors.mutedForeground }]}>
              Getting your location…
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.refreshBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={requestAndFetch}
        >
          <MaterialCommunityIcons name="refresh" size={20} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.key}
            style={[styles.filterChip, {
              backgroundColor: selected === cat.key ? colors.primary : colors.card,
              borderColor: selected === cat.key ? colors.primary : colors.border,
            }]}
            onPress={() => setSelected(cat.key)}
          >
            <MaterialCommunityIcons
              name={cat.icon as any}
              size={14}
              color={selected === cat.key ? "#FFFFFF" : colors.mutedForeground}
            />
            <Text style={[styles.filterChipText, { color: selected === cat.key ? "#FFFFFF" : colors.mutedForeground }]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centeredState}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
            Finding nearby services…
          </Text>
          <Text style={[styles.stateSubtext, { color: colors.mutedForeground }]}>
            Using your GPS location
          </Text>
        </View>
      ) : error ? (
        <GlassCard style={styles.errorCard}>
          <MaterialCommunityIcons name="map-marker-off" size={36} color={colors.primary} />
          <Text style={[styles.errorTitle, { color: colors.foreground }]}>Location Unavailable</Text>
          <Text style={[styles.errorText, { color: colors.mutedForeground }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
            onPress={requestAndFetch}
          >
            <MaterialCommunityIcons name="refresh" size={16} color="#FFFFFF" />
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard style={styles.errorCard}>
          <MaterialCommunityIcons name="filter-off" size={36} color={colors.mutedForeground} />
          <Text style={[styles.errorTitle, { color: colors.foreground }]}>
            No {selected === "all" ? "" : selected} services found
          </Text>
          <TouchableOpacity
            style={[styles.retryBtn, { backgroundColor: colors.muted }]}
            onPress={() => setSelected("all")}
          >
            <Text style={[styles.retryBtnText, { color: colors.foreground }]}>Show All</Text>
          </TouchableOpacity>
        </GlassCard>
      ) : (
        <>
          <Text style={[styles.resultsLabel, { color: colors.mutedForeground }]}>
            {filtered.length} result{filtered.length !== 1 ? "s" : ""} near you
          </Text>
          {filtered.map((place) => {
            const config = CATEGORY_CONFIG[place.type];
            const etaMin = Math.max(1, Math.round((place.distance / 30) * 60));
            return (
              <GlassCard key={place.id} style={styles.placeCard}>
                <View style={styles.placeHeader}>
                  <View style={[styles.placeIcon, { backgroundColor: config.color + "20" }]}>
                    <MaterialCommunityIcons name={config.icon} size={22} color={config.color} />
                  </View>
                  <View style={styles.placeInfo}>
                    <Text style={[styles.placeName, { color: colors.foreground }]} numberOfLines={1}>
                      {place.name}
                    </Text>
                    <Text style={[styles.placeAddress, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {place.address}
                    </Text>
                  </View>
                </View>
                <View style={styles.placeFooter}>
                  <View style={styles.placeStat}>
                    <MaterialCommunityIcons name="map-marker" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.placeStatText, { color: colors.foreground }]}>
                      {place.distance < 1 ? `${Math.round(place.distance * 1000)} m` : `${place.distance.toFixed(1)} km`}
                    </Text>
                  </View>
                  <View style={styles.placeStat}>
                    <MaterialCommunityIcons name="clock-outline" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.placeStatText, { color: colors.foreground }]}>{etaMin} min</Text>
                  </View>
                  <View style={styles.placeActions}>
                    {place.phone && (
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.accent + "20" }]}
                        onPress={() => callPlace(place)}
                      >
                        <MaterialCommunityIcons name="phone" size={16} color={colors.accent} />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.primary + "20" }]}
                      onPress={() => openMaps(place)}
                    >
                      <MaterialCommunityIcons name="directions" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </GlassCard>
            );
          })}
        </>
      )}

      {/* Emergency numbers always visible */}
      <GlassCard style={styles.emergencyCard} elevated>
        <Text style={[styles.emergencyTitle, { color: colors.foreground }]}>Emergency Numbers</Text>
        {([
          { label: "Police", number: "100", icon: "police-badge", color: "#0A84FF" },
          { label: "Fire", number: "101", icon: "fire-truck", color: "#FF9500" },
          { label: "Ambulance", number: "108", icon: "ambulance", color: "#FF3B30" },
          { label: "Emergency", number: "112", icon: "phone-alert", color: "#D00000" },
        ] as const).map((em) => (
          <TouchableOpacity
            key={em.number}
            style={styles.emergencyRow}
            onPress={() => Linking.openURL(`tel:${em.number}`)}
          >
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
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  locationInfo: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  refreshBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  filterScroll: { marginHorizontal: -16 },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  filterChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  filterChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  centeredState: { alignItems: "center", paddingVertical: 48, gap: 12 },
  stateText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  stateSubtext: { fontSize: 13, fontFamily: "Inter_400Regular" },
  errorCard: { alignItems: "center", gap: 12, paddingVertical: 28 },
  errorTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  retryBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  retryBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  resultsLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: -4 },
  placeCard: { gap: 10 },
  placeHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  placeIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  placeInfo: { flex: 1 },
  placeName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  placeAddress: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  placeFooter: { flexDirection: "row", alignItems: "center", gap: 12 },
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
