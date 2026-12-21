
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc, updateDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase";

export default function PrivacySettings({ navigation }) {
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load the user's saved privacy preference.
  useEffect(() => {
    let isMounted = true;

    const loadPrivacySettings = async () => {
      try {
        const currentUser = auth.currentUser;

        if (!currentUser) {
          throw new Error("Please log in again.");
        }

       const userRef = doc(db, "users", currentUser.uid);

const publicProfileRef = doc(
  db,
  "publicProfiles",
  currentUser.uid
);

const [userSnap, publicProfileSnap] = await Promise.all([
  getDoc(userRef),
  getDoc(publicProfileRef),
]);

console.log("USER DOC EXISTS:", userSnap.exists());
console.log("PUBLIC PROFILE EXISTS:", publicProfileSnap.exists());

console.log("USER FIELDS:", Object.keys(userSnap.data() || {}));

console.log(
  "PUBLIC PROFILE FIELDS:",
  Object.keys(publicProfileSnap.data() || {})
);

if (!userSnap.exists() || !publicProfileSnap.exists()) {
  throw new Error("Your profile information is incomplete.");
}

const userPrivacy = userSnap.data().isPrivate;
const publicPrivacy = publicProfileSnap.data().isPrivate;

console.log("USER PRIVACY:", userPrivacy);
console.log("PUBLIC PROFILE PRIVACY:", publicPrivacy);

if (
  typeof userPrivacy !== "boolean" ||
  typeof publicPrivacy !== "boolean" ||
  userPrivacy !== publicPrivacy
) {
  throw new Error("Your privacy settings are inconsistent.");
}

if (isMounted) {
  setIsPrivate(userPrivacy);
}
      } catch (error) {
        console.error("Privacy settings load error:", error);

        if (isMounted) {
          Alert.alert(
            "Unable to load settings",
            error.message || "Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPrivacySettings();

    return () => {
      isMounted = false;
    };
  }, []);

  // Save the selected privacy preference.
  const selectPrivacy = async (value) => {
    if (loading || saving) return;

    if (value === isPrivate) return;

    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert("Session expired", "Please log in again.");
      return;
    }

    try {
      setSaving(true);

      const userRef = doc(db, "users", currentUser.uid);
const publicProfileRef = doc(
  db,
  "publicProfiles",
  currentUser.uid
);

const batch = writeBatch(db);

batch.update(userRef, {
  isPrivate: value,
});

batch.update(publicProfileRef, {
  isPrivate: value,
});

await batch.commit();

      setIsPrivate(value);

      Alert.alert(
        "Settings updated",
        `Your account preference is now ${
          value ? "Private" : "Public"
        }.`
      );
    } catch (error) {
      console.error("Privacy settings save error:", error);

      Alert.alert(
        "Update failed",
        error.message || "Unable to update your privacy settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const isDisabled = loading || saving;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          disabled={saving}
        >
          <Ionicons name="arrow-back" size={25} color="#27364F" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Privacy & Security</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Account Privacy</Text>

        <Text style={styles.subtitle}>
          Choose who can see your Moments and interact with your account.
        </Text>

        {loading ? (
          <Text style={styles.statusText}>
            Loading your privacy settings...
          </Text>
        ) : (
          <>
            <TouchableOpacity
              style={[
                styles.option,
                !isPrivate && styles.selectedOption,
                isDisabled && styles.disabledOption,
              ]}
              onPress={() => selectPrivacy(false)}
              disabled={isDisabled}
              activeOpacity={0.8}
            >
              <View style={styles.iconBox}>
                <Ionicons
                  name="globe-outline"
                  size={27}
                  color="#1976B9"
                />
              </View>

              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>Public Account</Text>
                <Text style={styles.description}>
                  Anyone can view your public content.
                </Text>
              </View>

              <Ionicons
                name={!isPrivate ? "radio-button-on" : "radio-button-off"}
                size={23}
                color={!isPrivate ? "#D62962" : "#94A3B8"}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.option,
                isPrivate && styles.selectedOption,
                isDisabled && styles.disabledOption,
              ]}
              onPress={() => selectPrivacy(true)}
              disabled={isDisabled}
              activeOpacity={0.8}
            >
              <View style={styles.iconBox}>
                <Ionicons
                  name="lock-closed-outline"
                  size={27}
                  color="#1976B9"
                />
              </View>

              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>Private Account</Text>
                <Text style={styles.description}>
                  Only approved followers can view protected content.
                </Text>
              </View>

              <Ionicons
                name={isPrivate ? "radio-button-on" : "radio-button-off"}
                size={23}
                color={isPrivate ? "#D62962" : "#94A3B8"}
              />
            </TouchableOpacity>

            {saving && (
              <Text style={styles.statusText}>
                Saving your settings...
              </Text>
            )}
          </>
        )}

        <View style={styles.infoCard}>
          <Ionicons
            name="shield-checkmark-outline"
            size={24}
            color="#1976B9"
          />

          <Text style={styles.infoText}>
            Your privacy matters. This setting saves your account preference.
            Protected content access is not yet fully enforced and will be
            completed as part of our security implementation.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F5FA",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 18,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#27364F",
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 25,
    fontWeight: "700",
    color: "#27364F",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 8,
    marginBottom: 25,
    lineHeight: 21,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  selectedOption: {
    borderColor: "#D62962",
  },
  disabledOption: {
    opacity: 0.6,
  },
  iconBox: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    flex: 1,
    marginHorizontal: 12,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#27364F",
  },
  description: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
    lineHeight: 18,
  },
  statusText: {
    color: "#64748B",
    fontSize: 13,
    marginVertical: 12,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF3FA",
    padding: 15,
    borderRadius: 14,
    marginTop: 15,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: "#36536B",
    lineHeight: 20,
  },
});
