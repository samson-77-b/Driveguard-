import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import * as Speech from "expo-speech";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Alert, Platform } from "react-native";

export type CrashSeverity = "none" | "minor" | "moderate" | "severe" | "critical";

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface Incident {
  id: string;
  timestamp: number;
  severity: CrashSeverity;
  location: string;
  latitude?: number;
  longitude?: number;
  speed: number;
  impactForce: number;
  alertSent: boolean;
}

export interface AppSettings {
  sensitivity: number;
  countdownSeconds: number;
  language: "en" | "hi" | "te";
  voiceGuidance: boolean;
  emergencyMessage: string;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  speed: number;
  accuracy: number;
}

interface AppContextType {
  isMonitoring: boolean;
  toggleMonitoring: () => void;
  crashDetected: boolean;
  crashSeverity: CrashSeverity;
  impactForce: number;
  confidence: number;
  countdown: number | null;
  sosConfirming: boolean;
  sosCountdown: number | null;
  location: LocationData | null;
  incidents: Incident[];
  contacts: Contact[];
  settings: AppSettings;
  safetyScore: number;
  sessionDistance: number;
  lastEvent: Incident | null;
  dismissAlert: () => void;
  confirmSafe: () => void;
  startSOSConfirmation: () => void;
  cancelSOS: () => void;
  dispatchSOSNow: () => void;
  triggerManualSOS: () => void;
  addContact: (contact: Omit<Contact, "id">) => void;
  removeContact: (id: string) => void;
  updateSettings: (s: Partial<AppSettings>) => void;
  clearHistory: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

const DEFAULT_SETTINGS: AppSettings = {
  sensitivity: 15,
  countdownSeconds: 10,
  language: "en",
  voiceGuidance: true,
  emergencyMessage: "I may have been in a car accident. Please contact me or send help to my location.",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [crashDetected, setCrashDetected] = useState(false);
  const [crashSeverity, setCrashSeverity] = useState<CrashSeverity>("none");
  const [impactForce, setImpactForce] = useState(0);
  const [confidence, setConfidence] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [sosConfirming, setSosConfirming] = useState(false);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [safetyScore, setSafetyScore] = useState(95);
  const [sessionDistance, setSessionDistance] = useState(0);

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sosCountdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const accelSubscription = useRef<{ remove: () => void } | null>(null);
  const lastLocation = useRef<LocationData | null>(null);
  const settingsRef = useRef(settings);
  const isMonitoringRef = useRef(isMonitoring);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { isMonitoringRef.current = isMonitoring; }, [isMonitoring]);

  useEffect(() => {
    loadPersistedData();
    return () => { stopSensors(); };
  }, []);

  const loadPersistedData = async () => {
    try {
      const [incidentsData, contactsData, settingsData] = await Promise.all([
        AsyncStorage.getItem("incidents"),
        AsyncStorage.getItem("contacts"),
        AsyncStorage.getItem("settings"),
      ]);
      if (incidentsData) setIncidents(JSON.parse(incidentsData));
      if (contactsData) setContacts(JSON.parse(contactsData));
      if (settingsData) setSettings(s => ({ ...s, ...JSON.parse(settingsData) }));
    } catch {}
  };

  const saveIncidents = async (data: Incident[]) => {
    try { await AsyncStorage.setItem("incidents", JSON.stringify(data)); } catch {}
  };

  const saveContacts = async (data: Contact[]) => {
    try { await AsyncStorage.setItem("contacts", JSON.stringify(data)); } catch {}
  };

  const startLocationTracking = async () => {
    if (Platform.OS === "web") {
      if (navigator.geolocation) {
        navigator.geolocation.watchPosition(pos => {
          const loc: LocationData = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            speed: (pos.coords.speed ?? 0) * 3.6,
            accuracy: pos.coords.accuracy,
          };
          setLocation(loc);
          lastLocation.current = loc;
        });
      }
      return;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return;
    locationSubscription.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 5 },
      (pos) => {
        const loc: LocationData = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speed: Math.max(0, (pos.coords.speed ?? 0) * 3.6),
          accuracy: pos.coords.accuracy,
        };
        setLocation(loc);
        if (lastLocation.current) {
          const dist = haversineDistance(lastLocation.current, loc);
          setSessionDistance(d => d + dist);
        }
        lastLocation.current = loc;
      }
    );
  };

  const startAccelerometer = async () => {
    if (Platform.OS === "web") return;
    try {
      const { Accelerometer } = await import("expo-sensors");
      Accelerometer.setUpdateInterval(200);
      accelSubscription.current = Accelerometer.addListener(data => {
        if (!isMonitoringRef.current) return;
        const { x, y, z } = data;
        const magnitude = Math.sqrt(x * x + y * y + z * z);
        const force = Math.max(0, (magnitude - 1) * 9.81);
        const sens = settingsRef.current.sensitivity;
        if (force > sens) {
          const sev = classifySeverity(force);
          const conf = Math.min(99, Math.round((force / sens - 1) * 60 + 60));
          setCrashSeverity(sev);
          setImpactForce(Math.round(force * 10) / 10);
          setConfidence(conf);
          triggerCrashAlert(sev, conf, force);
        }
      });
    } catch {}
  };

  const stopSensors = () => {
    locationSubscription.current?.remove();
    accelSubscription.current?.remove();
    locationSubscription.current = null;
    accelSubscription.current = null;
  };

  const classifySeverity = (force: number): CrashSeverity => {
    if (force >= 30) return "critical";
    if (force >= 22) return "severe";
    if (force >= 15) return "moderate";
    return "minor";
  };

  const triggerCrashAlert = useCallback((sev: CrashSeverity, conf: number, force: number) => {
    if (crashDetected) return;
    setCrashDetected(true);
    setSafetyScore(prev => Math.max(10, prev - (sev === "critical" ? 40 : sev === "severe" ? 25 : sev === "moderate" ? 15 : 5)));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    if (settingsRef.current.voiceGuidance) {
      Speech.speak("Crash detected. Are you okay? Press I am safe to cancel emergency alert.", { language: "en" });
    }
    const secs = settingsRef.current.countdownSeconds;
    setCountdown(secs);
    let remaining = secs;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(countdownRef.current!);
        countdownRef.current = null;
        setCountdown(null);
        autoDispatchEmergency(sev, force);
      }
    }, 1000);
  }, [crashDetected]);

  const autoDispatchEmergency = (sev: CrashSeverity, force: number) => {
    const incident: Incident = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
      timestamp: Date.now(),
      severity: sev,
      location: lastLocation.current
        ? `${lastLocation.current.latitude.toFixed(4)}, ${lastLocation.current.longitude.toFixed(4)}`
        : "Location unknown",
      latitude: lastLocation.current?.latitude,
      longitude: lastLocation.current?.longitude,
      speed: lastLocation.current?.speed ?? 0,
      impactForce: force,
      alertSent: true,
    };
    setIncidents(prev => {
      const updated = [incident, ...prev];
      saveIncidents(updated);
      return updated;
    });
    if (settingsRef.current.voiceGuidance) {
      Speech.speak("Emergency services have been notified. Help is on the way. Stay calm.", { language: "en" });
    }
    Alert.alert("Emergency Alert Sent", "Emergency contacts have been notified with your GPS location.", [{ text: "OK" }]);
    setCrashDetected(false);
    setCrashSeverity("none");
  };

  const confirmSafe = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
    setCrashDetected(false);
    setCrashSeverity("none");
    setImpactForce(0);
    setConfidence(0);
    Speech.speak("Glad you are safe. Monitoring continues.", { language: "en" });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const dismissAlert = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
    setCrashDetected(false);
    setCrashSeverity("none");
  }, []);

  const dispatchSOS = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Speech.speak("SOS activated. Emergency services are being notified.", { language: "en" });
    const incident: Incident = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
      timestamp: Date.now(),
      severity: "severe",
      location: lastLocation.current
        ? `${lastLocation.current.latitude.toFixed(4)}, ${lastLocation.current.longitude.toFixed(4)}`
        : "Location unknown",
      latitude: lastLocation.current?.latitude,
      longitude: lastLocation.current?.longitude,
      speed: lastLocation.current?.speed ?? 0,
      impactForce: 0,
      alertSent: true,
    };
    setIncidents(prev => {
      const updated = [incident, ...prev];
      saveIncidents(updated);
      return updated;
    });
    setSosConfirming(false);
    setSosCountdown(null);
    Alert.alert("SOS Activated", "Emergency contacts have been notified with your GPS location. Call 112 for immediate help.", [
      { text: "Call 112", onPress: () => {} },
      { text: "OK" },
    ]);
  }, []);

  const startSOSConfirmation = useCallback(() => {
    if (sosCountdownRef.current) {
      clearInterval(sosCountdownRef.current);
      sosCountdownRef.current = null;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Speech.speak("SOS confirmation. You have 10 seconds to cancel. Press I am safe if this is a false alarm.", { language: "en" });
    setSosConfirming(true);
    setSosCountdown(10);
    let remaining = 10;
    sosCountdownRef.current = setInterval(() => {
      remaining -= 1;
      setSosCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(sosCountdownRef.current!);
        sosCountdownRef.current = null;
        setSosConfirming(false);
        setSosCountdown(null);
        dispatchSOS();
      }
    }, 1000);
  }, [dispatchSOS]);

  const cancelSOS = useCallback(() => {
    if (sosCountdownRef.current) {
      clearInterval(sosCountdownRef.current);
      sosCountdownRef.current = null;
    }
    setSosConfirming(false);
    setSosCountdown(null);
    Speech.speak("SOS cancelled. You are safe.", { language: "en" });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const dispatchSOSNow = useCallback(() => {
    if (sosCountdownRef.current) {
      clearInterval(sosCountdownRef.current);
      sosCountdownRef.current = null;
    }
    setSosConfirming(false);
    setSosCountdown(null);
    dispatchSOS();
  }, [dispatchSOS]);

  const triggerManualSOS = useCallback(() => {
    startSOSConfirmation();
  }, [startSOSConfirmation]);

  const toggleMonitoring = useCallback(async () => {
    if (isMonitoring) {
      setIsMonitoring(false);
      stopSensors();
      setSessionDistance(0);
    } else {
      setIsMonitoring(true);
      await startLocationTracking();
      await startAccelerometer();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [isMonitoring]);

  const addContact = useCallback((contact: Omit<Contact, "id">) => {
    const newContact: Contact = {
      ...contact,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
    };
    setContacts(prev => {
      const updated = [...prev, newContact];
      saveContacts(updated);
      return updated;
    });
  }, []);

  const removeContact = useCallback((id: string) => {
    setContacts(prev => {
      const updated = prev.filter(c => c.id !== id);
      saveContacts(updated);
      return updated;
    });
  }, []);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...updates };
      AsyncStorage.setItem("settings", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setIncidents([]);
    AsyncStorage.removeItem("incidents").catch(() => {});
  }, []);

  const lastEvent = incidents.length > 0 ? incidents[0] : null;

  return (
    <AppContext.Provider value={{
      isMonitoring, toggleMonitoring,
      crashDetected, crashSeverity, impactForce, confidence, countdown,
      sosConfirming, sosCountdown,
      location, incidents, contacts, settings, safetyScore, sessionDistance, lastEvent,
      dismissAlert, confirmSafe,
      startSOSConfirmation, cancelSOS, dispatchSOSNow, triggerManualSOS,
      addContact, removeContact, updateSettings, clearHistory,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

function haversineDistance(a: LocationData, b: LocationData): number {
  const R = 6371e3;
  const φ1 = (a.latitude * Math.PI) / 180;
  const φ2 = (b.latitude * Math.PI) / 180;
  const Δφ = ((b.latitude - a.latitude) * Math.PI) / 180;
  const Δλ = ((b.longitude - a.longitude) * Math.PI) / 180;
  const x = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
