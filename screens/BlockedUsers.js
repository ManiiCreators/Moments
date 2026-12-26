
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { auth, db } from "../firebase";
import {
  collection,
  getDocs,
  doc,
  deleteDoc,
} from "firebase/firestore";

export default function BlockedUsers({ navigation }) {
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unblockingId, setUnblockingId] = useState(null);

  const loadBlockedUsers = useCallback(async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setBlockedUsers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const blockedRef = collection(
        db,
        "blocks",
        currentUser.uid,
        "blockedUsers"
      );

      const snapshot = await getDocs(blockedRef);

      const users = snapshot.docs.map((item) => {
  const data = item.data();

  return {
    id: item.id,
    name: data.name || "Moments User",
    username: data.username || "",
    photoURL: data.photoURL || "",
  };
});

      setBlockedUsers(users);
    } catch (error) {
      console.log("Load blocked users error:", error);
      Alert.alert(
        "Error",
        "Unable to load your blocked users. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBlockedUsers();
    }, [loadBlockedUsers])
  );

  const handleUnblock = (blockedUserId) => {
    Alert.alert(
      "Unblock User",
      "Are you sure you want to unblock this account?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Unblock",
          onPress: async () => {
            if (unblockingId) return;

            const currentUser = auth.currentUser;
            if (!currentUser) return;

            setUnblockingId(blockedUserId);

            try {
              const blockRef = doc(
                db,
                "blocks",
                currentUser.uid,
                "blockedUsers",
                blockedUserId
              );

              await deleteDoc(blockRef);

              setBlockedUsers((previous) =>
                previous.filter((item) => item.id !== blockedUserId)
              );

              Alert.alert("Success", "User unblocked successfully.");
            } catch (error) {
              console.log("Unblock error:", error);
              Alert.alert(
                "Unblock failed",
                "Unable to unblock this user. Please try again."
              );
            } finally {
              setUnblockingId(null);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading blocked users...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Blocked Users</Text>
        <Text style={styles.subtitle}>
          Manage accounts you've blocked
        </Text>
      </View>

      <FlatList
        data={blockedUsers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>🚫</Text>
            <Text style={styles.emptyTitle}>No blocked users</Text>
            <Text style={styles.emptyText}>
              Accounts you block will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            {item.photoURL ? (
  <Image
    source={{ uri: item.photoURL }}
    style={styles.userAvatar}
  />
) : (
  <View style={styles.userAvatarFallback}>
    <Text style={styles.avatarLetter}>
      {(item.name || "M").charAt(0).toUpperCase()}
    </Text>
  </View>
)}
            <View style={styles.userInfo}>
              <Text style={styles.userTitle}>
  {item.name}
</Text>

{item.username ? (
  <Text style={styles.userId}>
    @{item.username}
  </Text>
) : (
  <Text style={styles.userId}>
    User ID: {item.id}
  </Text>
)}
            </View>

            <TouchableOpacity
              style={styles.unblockButton}
              disabled={unblockingId !== null}
              onPress={() => handleUnblock(item.id)}
            >
              {unblockingId === item.id ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.unblockText}>Unblock</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    padding: 20,
    paddingTop: 55,
    backgroundColor: "#FFFFFF",
  },
  backText: {
    color: "#2563EB",
    fontSize: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 6,
  },
  list: {
    padding: 16,
    flexGrow: 1,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
    marginRight: 10,
  },
  userTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
  },
  userId: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 6,
  },
  unblockButton: {
    backgroundColor: "#2563EB",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  unblockText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: "#64748B",
  },
  emptyIcon: {
    fontSize: 42,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#111827",
  },
  emptyText: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 8,
    textAlign: "center",
  },
  userAvatar: {
  width: 52,
  height: 52,
  borderRadius: 26,
  marginRight: 12,
  backgroundColor: "#E2E8F0",
},

userAvatarFallback: {
  width: 52,
  height: 52,
  borderRadius: 26,
  marginRight: 12,
  backgroundColor: "#FCE7EF",
  justifyContent: "center",
  alignItems: "center",
},

avatarLetter: {
  fontSize: 22,
  fontWeight: "bold",
  color: "#DB3265",
},

});
