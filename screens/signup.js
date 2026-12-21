
import React, { useState } from "react";

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";

import { auth, db } from "../firebase";

import {
  createUserWithEmailAndPassword,
} from "firebase/auth";

import {
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

export default function Signup({ navigation }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      Alert.alert(
        "Missing details",
        "Please fill all fields."
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        "Invalid password",
        "Password must contain at least 6 characters."
      );
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

      const uid = userCredential.user.uid;

      const batch = writeBatch(db);
      const createdAt = serverTimestamp();

      // PRIVATE ACCOUNT DOCUMENT
      batch.set(
        doc(db, "users", uid),
        {
          uid,
          email: cleanEmail,
          isPrivate: false,
          isOnline: true,
          createdAt,

          // Temporary compatibility fields.
          // Keep until dependent screens are migrated.
          name: cleanName,
          photoURL: "",
          bio: "",
          followers: [],
          following: [],
        }
      );

      // PUBLIC PROFILE DOCUMENT
      batch.set(
        doc(db, "publicProfiles", uid),
        {
          uid,
          name: cleanName,
          username: "",
          bio: "",
          photoURL: "",
          coverURL: "",
          isPrivate: false,
          createdAt,
        }
      );

      await batch.commit();

      Alert.alert(
        "Success",
        "Your Moments account has been created!",
        [
          {
            text: "OK",
            onPress: () => navigation.navigate("Login"),
          },
        ]
      );

    } catch (error) {
      console.log("Signup error:", error);

      Alert.alert(
        "Signup failed",
        error.code === "auth/email-already-in-use"
          ? "This email is already registered."
          : error.code === "auth/invalid-email"
          ? "Please enter a valid email address."
          : error.message || "Unable to create your account."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Create Account
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
      />

      <TouchableOpacity
        style={[
          styles.button,
          loading && styles.disabledButton,
        ]}
        onPress={handleSignup}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Sign Up
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#FFFFFF",
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#E1306C",
  },

  input: {
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
  },

  button: {
    backgroundColor: "#E1306C",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.7,
  },

  buttonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 18,
  },
});
