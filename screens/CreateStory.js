import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { db, auth } from "../firebase";
import { collection, addDoc, Timestamp, doc, getDoc,} from "firebase/firestore";
export default function CreateStory({ navigation }) {
  const [image, setImage] = useState(null);

  const [uploading, setUploading] = useState(false);
const uploadingRef = useRef(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

const uploadToCloudinary = async (imageUri) => {
  const data = new FormData();
  const file = new File(imageUri);

  data.append("file", file);
  data.append("upload_preset", "moments_upload");

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/kn56xivr/image/upload",
    {
      method: "POST",
      body: data,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || "Image upload failed.");
  }

  return result.secure_url;
};

  const postStory = async () => {
  if (uploadingRef.current) return;

  if (!image) {
    alert("Please select an image.");
    return;
  }

  uploadingRef.current = true;
  setUploading(true);

  try {
    // 1. Verify authentication
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Please log in to upload a story.");
    }

    // 2. Read public profile and privacy settings
    const profileRef = doc(
      db,
      "publicProfiles",
      currentUser.uid
    );

    const profileSnap = await getDoc(profileRef);

    if (!profileSnap.exists()) {
      throw new Error("Your profile could not be found.");
    }

    const userData = profileSnap.data();

    if (typeof userData.isPrivate !== "boolean") {
      throw new Error("Account privacy settings are unavailable.");
    }

    // 3. Upload image
    const imageUrl = await uploadToCloudinary(image);

    // 4. Save story with correct visibility
    const isPrivate = userData.isPrivate;

    await addDoc(collection(db, "stories"), {
      imageUrl,
      uid: currentUser.uid,
      name: userData.name || "",
      photoURL: userData.photoURL || "",
      visibility: isPrivate ? "followers" : "public",
      createdAt: Timestamp.now(),
    });

    alert("Story uploaded!");

    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("Home");
    }

  } catch (error) {
    console.log("Story upload error:", error);
    alert(error.message || "Unable to upload story.");
  } finally {
    uploadingRef.current = false;
    setUploading(false);
  }
};

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={pickImage}>
        {image ? (
          <Image source={{ uri: image }} style={styles.image} />
        ) : (
          <View style={styles.placeholder}>
            <Text>Select Story Image</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
  style={[
    styles.button,
    uploading && { opacity: 0.6 },
  ]}
  onPress={postStory}
  disabled={uploading}
>
  <Text style={styles.buttonText}>
    {uploading ? "Uploading..." : "Upload Story"}
  </Text>
</TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  image: {
    width: 250,
    height: 400,
    borderRadius: 10,
  },
  placeholder: {
    width: 250,
    height: 400,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
  },
  button: {
    marginTop: 20,
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 10,
    width: "80%",
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
  },
});