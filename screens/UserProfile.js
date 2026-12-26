
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";

import { auth, db } from "../firebase";

import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import { followUser as createFollow } from "./followService";

export default function UserProfile({ route, navigation }) {
  const { user } = route.params;
  const userId = user.id || user.uid;

  const followInProgress = useRef(false);

  const blockInProgressRef = useRef(false);

  const [profile, setProfile] = useState(user);
  const [followStatus, setFollowStatus] = useState("none");
  const [followersCount, setFollowersCount] = useState(
    user.followersCount || user.followers?.length || 0
  );
  const [loading, setLoading] = useState(true);

  const [isBlocked, setIsBlocked] = useState(false);
  const [blockInProgress, setBlockInProgress] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const currentUser = auth.currentUser;
if (!currentUser || !userId) return;

// Check whether the current user has blocked this profile
const blockRef = doc(
  db,
  "blocks",
  currentUser.uid,
  "blockedUsers",
  userId
);

const blockSnap = await getDoc(blockRef);

if (!active) return;

setIsBlocked(blockSnap.exists());

if (blockSnap.exists()) {
  setProfile(user);
  setFollowStatus("none");
  return;
}

const publicRef = doc(db, "publicProfiles", userId);
        const publicSnap = await getDoc(publicRef);

        if (!publicSnap.exists()) {
          throw new Error("This profile is unavailable.");
        }

        const publicData = publicSnap.data();

        if (!active) return;

        setProfile({
          ...publicData,
          id: userId,
        });

        setFollowersCount(
          publicData.followersCount || 0
        );

        if (currentUser.uid === userId) return;

        const relationshipId = `${currentUser.uid}_${userId}`;

        const relationshipRef = doc(
          db,
          "followRelationships",
          relationshipId
        );

        const relationshipSnap = await getDoc(relationshipRef);

        if (!active) return;

        if (relationshipSnap.exists()) {
          setFollowStatus(relationshipSnap.data().status);
        } else {
          setFollowStatus("none");
        }
      } catch (error) {
        console.log("User profile loading error:", error);

        if (active) {
          Alert.alert(
            "Profile unavailable",
            error.message || "Unable to load this profile."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [userId]);

  const handleFollow = async () => {
    if (followInProgress.current) return;

    followInProgress.current = true;

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        Alert.alert("Login required", "Please log in again.");
        return;
      }

      if (currentUser.uid === userId) return;

      const result = await createFollow(userId);

      if (result.status === "accepted") {
        setFollowStatus("accepted");
        Alert.alert("Success", "You are now following this user.");
      } else if (result.status === "pending") {
        setFollowStatus("pending");
        Alert.alert("Request sent", "Your follow request is pending.");
      } else if (result.status === "already_following") {
        setFollowStatus("accepted");
      } else if (result.status === "request_pending") {
        setFollowStatus("pending");
      }
    } catch (error) {
      console.log("Follow error:", error);
      Alert.alert("Follow failed", error.message);
    } finally {
      followInProgress.current = false;
    }
  };

  const handleUnfollow = async () => {
    if (followInProgress.current) return;

    followInProgress.current = true;

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      const relationshipId = `${currentUser.uid}_${userId}`;

      await deleteDoc(
        doc(db, "followRelationships", relationshipId)
      );

      setFollowStatus("none");
      Alert.alert("Success", "You unfollowed this user.");
    } catch (error) {
      console.log("Unfollow error:", error);
      Alert.alert("Unfollow failed", error.message);
    } finally {
      followInProgress.current = false;
    }
  };

  
    const handleBlockToggle = () => {
  const currentUser = auth.currentUser;

  if (!currentUser || !userId || currentUser.uid === userId) {
    return;
  }

  const action = isBlocked ? "Unblock" : "Block";

  Alert.alert(
    `${action} user`,
    isBlocked
      ? "This user will be able to interact with you again."
      : "This user will no longer be able to view your protected profile content or interact with you.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: action,
        style: "destructive",
        onPress: async () => {
        if (blockInProgressRef.current) return;

blockInProgressRef.current = true;
setBlockInProgress(true);

          try {
            const blockRef = doc(
              db,
              "blocks",
              currentUser.uid,
              "blockedUsers",
              userId
            );

            if (isBlocked) {
              await deleteDoc(blockRef);
              setIsBlocked(false);
              Alert.alert("Success", "User unblocked.");
           } else {
  // 1. Create the block record first.
  await setDoc(blockRef, {
    name: profile.name || user.name || "Moments User",
    username: profile.username || user.username || "",
    photoURL: profile.photoURL || user.photoURL || "",
    createdAt: serverTimestamp(),
  });

  setIsBlocked(true);
  setFollowStatus("none");

  // 2. Check both possible follow directions.
  const relationshipIds = [
    `${currentUser.uid}_${userId}`,
    `${userId}_${currentUser.uid}`,
  ];

  let cleanupFailed = false;

  for (const relationshipId of relationshipIds) {
    try {
      const relationshipRef = doc(
        db,
        "followRelationships",
        relationshipId
      );

      const relationshipSnap = await getDoc(relationshipRef);

      if (!relationshipSnap.exists()) continue;

      const relationship = relationshipSnap.data();

      const isMyOutgoingPending =
        relationship.requesterId === currentUser.uid &&
        relationship.status === "pending";

      const isAccepted =
        relationship.status === "accepted";

      if (isAccepted || isMyOutgoingPending) {
        await deleteDoc(relationshipRef);
      }
    } catch (cleanupError) {
      cleanupFailed = true;
      console.log(
        "Follow relationship cleanup error:",
        cleanupError.code || cleanupError.message
      );
    }
  }

  if (cleanupFailed) {
    Alert.alert(
      "User blocked",
      "The account was blocked, but some follow relationships could not be removed. Please check the Firebase permissions."
    );
  } else {
    Alert.alert(
      "Success",
      "User blocked and eligible follow relationships removed."
    );
  }
}
          } catch (error) {
            console.log("Block action error:", error);
            Alert.alert(
              "Action failed",
              error.message || "Please try again."
            );
          } finally {
            blockInProgressRef.current = false;
            setBlockInProgress(false);
          }
        },
      },
    ]
  );
};

if (loading) {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#007AFF" />
    </View>
  );
}

  const isOwnProfile = auth.currentUser?.uid === userId;

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        padding: 20,
        backgroundColor: "#fff",
      }}
    >
      <Image
        source={
          profile.photoURL
            ? { uri: profile.photoURL }
            : require("../assets/icon.png")
        }
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          marginTop: 30,
        }}
      />

      <Text style={{ fontSize: 28, fontWeight: "bold", marginTop: 20 }}>
        {profile.name || "Moments User"}
      </Text>

      <Text style={{ fontSize: 18, marginTop: 10 }}>
        {profile.bio || "No bio yet"}
      </Text>

      <TouchableOpacity
        onPress={() =>
          navigation.navigate("Followers", { user: profile })
        }
        style={{ marginTop: 10 }}
      >
        <Text style={{ fontSize: 16 }}>
          Followers: {followersCount}
        </Text>
      </TouchableOpacity>

     {!isOwnProfile && (
  <>
    {!isBlocked && (
      <>
        <TouchableOpacity
          onPress={
            followStatus === "accepted"
              ? handleUnfollow
              : followStatus === "pending"
              ? undefined
              : handleFollow
          }
          disabled={
            followInProgress.current ||
            followStatus === "pending"
          }
          style={{
            backgroundColor:
              followStatus === "accepted"
                ? "#888"
                : followStatus === "pending"
                ? "#999"
                : "#007AFF",
            padding: 15,
            borderRadius: 10,
            marginTop: 20,
          }}
        >
          <Text
            style={{
              color: "white",
              textAlign: "center",
              fontWeight: "bold",
              fontSize: 18,
            }}
          >
            {followStatus === "accepted"
              ? "Following"
              : followStatus === "pending"
              ? "Requested"
              : "Follow"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            navigation.navigate("Chat", { user: profile })
          }
          style={{
            backgroundColor: "#28A745",
            padding: 15,
            borderRadius: 10,
            marginTop: 15,
            width: 150,
          }}
        >
          <Text
            style={{
              color: "white",
              textAlign: "center",
              fontWeight: "bold",
              fontSize: 18,
            }}
          >
            💬 Message
          </Text>
        </TouchableOpacity>
      </>
    )}

    <TouchableOpacity
      onPress={handleBlockToggle}
      disabled={blockInProgress}
      style={{
        backgroundColor: isBlocked ? "#64748B" : "#DC2626",
        padding: 15,
        borderRadius: 10,
        marginTop: 15,
        width: 150,
      }}
    >
      {blockInProgress ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text
          style={{
            color: "#FFFFFF",
            textAlign: "center",
            fontWeight: "bold",
            fontSize: 16,
          }}
        >
          {isBlocked ? "Unblock User" : "🚫 Block User"}
        </Text>
      )}
    </TouchableOpacity>
  </>
)}
    </View>
  );
}
