import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../firebase";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";

export default function EditProfile({ navigation }) {
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  
const loadProfile = async () => {
  try {
    if (!auth.currentUser) return;

    const uid = auth.currentUser.uid;

    // First read the new public profile document.
    const publicRef = doc(db, "publicProfiles", uid);
    const publicSnap = await getDoc(publicRef);

    let data;

    if (publicSnap.exists()) {
      data = publicSnap.data();
    } else {
      // Temporary fallback for older accounts.
      const legacyRef = doc(db, "users", uid);
      const legacySnap = await getDoc(legacyRef);

      if (!legacySnap.exists()) return;

      data = legacySnap.data();
    }

    setName(data.name || "");
    setUsername(data.username || "");
    setBio(data.bio || "");
    setLocation(data.location || "");
  } catch (error) {
    console.log("Load profile error:", error);
    Alert.alert(
      "Error",
      "Unable to load profile details."
    );
  }
};

 
const normalizeCity = (city) => {
  return (city || "")
    .trim()
    .toLowerCase()
    .replace(/,\s*india$/i, "")
    .trim();
};

const getCityGroupKey = (city) => {
  const cityKey = normalizeCity(city);

  const cityGroups = {
    kakinada: ["kakinada", "sarpavaram"],
  };

  const matchedGroup = Object.entries(cityGroups).find(
    ([groupKey, cityKeys]) =>
      groupKey === cityKey || cityKeys.includes(cityKey)
  );

  return matchedGroup ? matchedGroup[0] : cityKey;
};


  

const saveProfile = async () => {
  if (!auth.currentUser) {
    Alert.alert("Error", "Please login again.");
    return;
  }

  const uid = auth.currentUser.uid;
  const cleanName = name.trim();
  const normalizedUsername = username.trim().replace(/^@/, "").toLowerCase();

  if (!cleanName) {
    Alert.alert("Validation", "Name is required.");
    return;
  }

  if (!/^[a-z0-9_.]{3,30}$/.test(normalizedUsername)) {
    Alert.alert(
      "Invalid Username",
      "Username must be 3–30 characters and contain only letters, numbers, dots, or underscores."
    );
    return;
  }

  setLoading(true);

  try {
    const profileRef = doc(db, "publicProfiles", uid);
    const legacyRef = doc(db, "users", uid);
    const newLookupRef = doc(db, "usernameLookup", normalizedUsername);

    await runTransaction(db, async (transaction) => {
      // Read all required documents before writing.
      const profileSnap = await transaction.get(profileRef);
      const legacySnap = profileSnap.exists()
        ? null
        : await transaction.get(legacyRef);

      const oldProfile = profileSnap.exists()
        ? profileSnap.data()
        : legacySnap?.exists()
          ? legacySnap.data()
          : {};

      const oldUsername = (oldProfile.username || "")
        .trim()
        .replace(/^@/, "")
        .toLowerCase();

      const newLookupSnap = await transaction.get(newLookupRef);

      let oldLookupRef = null;
      let oldLookupSnap = null;

      if (oldUsername && oldUsername !== normalizedUsername) {
        oldLookupRef = doc(db, "usernameLookup", oldUsername);
        oldLookupSnap = await transaction.get(oldLookupRef);
      }

      // Reject a username owned by another account.
      if (
        newLookupSnap.exists() &&
        newLookupSnap.data().uid !== uid
      ) {
        throw new Error("USERNAME_TAKEN");
      }

      const profileData = {
        uid,
        name: cleanName,
        username: normalizedUsername,
        bio: bio.trim(),
        location: location.trim(),
        cityKey: normalizeCity(location),
        cityGroupKey: getCityGroupKey(location),
        photoURL: oldProfile.photoURL || "",
        coverURL: oldProfile.coverURL || "",
        isPrivate: oldProfile.isPrivate === true,
      };

      if (profileSnap.exists()) {
        transaction.set(profileRef, profileData, { merge: true });
      } else {
        transaction.set(profileRef, {
          ...profileData,
          createdAt: oldProfile.createdAt || serverTimestamp(),
        });
      }

      // Create the new mapping only if it does not already belong to this user.
      if (!newLookupSnap.exists()) {
        transaction.set(newLookupRef, {
          uid,
          username: normalizedUsername,
          updatedAt: serverTimestamp(),
        });
      }

      // Remove the old mapping only when it belongs to this user.
      if (
        oldLookupSnap?.exists() &&
        oldLookupSnap.data().uid === uid
      ) {
        transaction.delete(oldLookupRef);
      }
    });

    Alert.alert("Success", "Profile updated successfully.");
    navigation.goBack();

  } catch (error) {
    console.error("Profile update error:", error);

    if (error.message === "USERNAME_TAKEN") {
      Alert.alert("Username unavailable", "Please choose another username.");
    } else {
      Alert.alert("Error", "Could not update your profile. Please try again.");
    }
  } finally {
    setLoading(false);
  }
};



  return (
    <View style={styles.container}>
      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() =>
            navigation.goBack()
          }
          style={styles.backButton}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color="#1E2B42"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Edit Profile
        </Text>

        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          styles.scrollContent
        }
      >
        {/* NAME */}

        <Text style={styles.label}>
          Name
        </Text>

        <View style={styles.inputBox}>
          <Ionicons
            name="person-outline"
            size={21}
            color="#64748B"
          />

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* USERNAME */}

        <Text style={styles.label}>
          Username
        </Text>

        <View style={styles.inputBox}>
          <Ionicons
            name="at-outline"
            size={21}
            color="#64748B"
          />

          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="@username"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        {/* BIO */}

        <Text style={styles.label}>
          Bio
        </Text>

        <View style={styles.bioBox}>
          <TextInput
            style={styles.bioInput}
            value={bio}
            onChangeText={setBio}
            placeholder="Tell people about yourself..."
            placeholderTextColor="#94A3B8"
            multiline
            maxLength={150}
            textAlignVertical="top"
          />
        </View>

        <Text style={styles.characterCount}>
          {bio.length}/150
        </Text>

        {/* LOCATION */}

        <Text style={styles.label}>
          Location
        </Text>

        <View style={styles.inputBox}>
          <Ionicons
            name="location-outline"
            size={21}
            color="#64748B"
          />

          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="Enter your city (e.g. Kakinada)"
            placeholderTextColor="#94A3B8"
          />
        </View>

        {/* SAVE BUTTON */}

        <TouchableOpacity
          style={[
            styles.saveButton,
            loading && styles.disabledButton,
          ]}
          onPress={saveProfile}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : (
            <>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color="#FFFFFF"
              />

              <Text
                style={styles.saveText}
              >
                Save Changes
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F5FA",
  },

  /* HEADER */

  header: {
    height: 65,
    backgroundColor: "#FFFFFF",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    paddingHorizontal: 18,

    borderBottomWidth: 1,
    borderBottomColor: "#E8EDF3",
  },

  backButton: {
    width: 40,
    height: 40,

    borderRadius: 20,

    backgroundColor: "#F3F5FA",

    justifyContent: "center",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E2B42",
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 50,
  },

  /* FORM */

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#27364F",

    marginBottom: 8,
    marginTop: 8,
  },

  inputBox: {
    height: 56,

    backgroundColor: "#FFFFFF",

    borderRadius: 14,

    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: 15,

    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  input: {
    flex: 1,

    fontSize: 16,
    color: "#1E2B42",

    marginLeft: 10,
  },

  /* BIO */

  bioBox: {
    height: 125,

    backgroundColor: "#FFFFFF",

    borderRadius: 14,

    padding: 14,

    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  bioInput: {
    flex: 1,

    fontSize: 16,
    color: "#1E2B42",
  },

  characterCount: {
    fontSize: 12,
    color: "#94A3B8",

    textAlign: "right",

    marginTop: 5,
  },

  /* SAVE */

  saveButton: {
    height: 56,

    backgroundColor: "#D62962",

    borderRadius: 16,

    marginTop: 35,

    flexDirection: "row",

    justifyContent: "center",
    alignItems: "center",

    elevation: 4,
  },

  disabledButton: {
    opacity: 0.7,
  },

  saveText: {
    color: "#FFFFFF",

    fontSize: 17,
    fontWeight: "800",

    marginLeft: 8,
  },
});