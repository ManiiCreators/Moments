import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";

import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";


import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase";

export default function Notifications({ navigation }) {
    
const [notifications, setNotifications] = useState([]);

 useEffect(() => {
  let unsubscribeNotifications = null;

  const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
    // Clean up previous notification listener
    if (unsubscribeNotifications) {
      unsubscribeNotifications();
      unsubscribeNotifications = null;
    }

    if (!user) {
      setNotifications([]);
      return;
    }

    console.log("Logged-in user UID:", user.uid);

    const q = query(
      collection(db, "Notification"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    unsubscribeNotifications = onSnapshot(
      q,
      (snapshot) => {
        console.log("Notifications found:", snapshot.size);

        const data = snapshot.docs.map((notificationDoc) => ({
          id: notificationDoc.id,
          ...notificationDoc.data(),
        }));

        setNotifications(data);
      },
      (error) => {
        console.log("Notification error:", error);
      }
    );
  });

  return () => {
    unsubscribeAuth();

    if (unsubscribeNotifications) {
      unsubscribeNotifications();
    }
  };
}, []);



const handleFollowRequest = async (item, decision) => {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.uid !== item.userId) {
      Alert.alert("Error", "You are not authorized to manage this request.");
      return;
    }

    if (!["accepted", "rejected"].includes(decision)) {
      throw new Error("Invalid decision.");
    }

    const relationshipId = `${item.senderId}_${item.userId}`;

    const relationshipRef = doc(
      db,
      "followRelationships",
      relationshipId
    );

    await runTransaction(db, async (transaction) => {
      const relationshipSnap = await transaction.get(relationshipRef);

      if (!relationshipSnap.exists()) {
        throw new Error("Follow request no longer exists.");
      }

      const relationship = relationshipSnap.data();

      if (
        relationship.requesterId !== item.senderId ||
        relationship.recipientId !== item.userId ||
        relationship.status !== "pending"
      ) {
        throw new Error("This request is no longer pending.");
      }

      transaction.update(relationshipRef, {
        status: decision,
        updatedAt: serverTimestamp(),
      });
    });

    console.log("STEP 1: Relationship updated successfully");

    await updateDoc(
      doc(db, "Notification", item.id),
      { isRead: true }
    );

    console.log("STEP 2: Notification marked as read");

    Alert.alert(
      "Success",
      decision === "accepted"
        ? "Follow request accepted!"
        : "Follow request rejected."
    );

  } catch (error) {
    console.log("Follow request error:", error);
    Alert.alert(
      "Request failed",
      error.message || "Unable to process request."
    );
  }
};



  const renderNotification = ({ item }) => {
  const isComment = item.type === "comment";
  const isLike = item.type === "like";
  const isStoryReply = item.type === "storyReply";
  const isFollow =
  item.type === "follow" ||
  item.type === "followRequest";
  console.log("FOLLOW PHOTO URL:", item.senderPhotoURL);

  return (
  <View
  style={[
    styles.notification,
    item.isRead === false && styles.unread,
    item.type === "followRequest" && {
      flexDirection: "column",
    },
  ]}
>
    <TouchableOpacity
      style={{ flex: 1, flexDirection: "row" }}
      activeOpacity={0.7}
      onPress={async () => {
        try {
          if (item.type === "followRequest") {
  return;
}
    if (!item.isRead) {
     console.log("CURRENT UID:", auth.currentUser?.uid);
console.log("NOTIFICATION USER ID:", item.userId);
console.log("NOTIFICATION ID:", item.id);
console.log("NOTIFICATION READ STATUS:", item.isRead);

console.log("STEP 2: Updating notification");

await updateDoc(
  doc(db, "Notification", item.id),
  { isRead: true }
);

console.log("STEP 3: Notification updated successfully");
    }

    if (item.type === "storyReply") {
  navigation.navigate("RepliesTest");
  return;
}

  if (item.type === "follow") {
  try {
    const senderRef = doc(db, "users", item.senderId);
    const senderSnap = await getDoc(senderRef);

    if (senderSnap.exists()) {
      navigation.navigate("UserProfile", {
        user: {
          id: senderSnap.id,
          ...senderSnap.data(),
        },
      });
    } else {
      alert("User profile not found.");
    }
  } catch (error) {
    console.log("Error opening follower profile:", error);
  }

  return;
  }

   if (!item.postId) {
   alert("This is an older notification.");
   return;
   }
   if (item.type === "comment")
     {
      navigation.navigate("Comment", {
        postId: item.postId,
      });
    } else if (item.type === "like") {
      navigation.navigate("Home", {
        postId: item.postId,
      });
    }
    } catch (error) {
    console.log("Notification update error:", error);
    }
    }}
     >
        {/* Icon */}
    <View style={styles.iconContainer}>
    {isFollow && item.senderPhotoURL ? (
    <Image
      source={{ uri: item.senderPhotoURL }}
      style={styles.profileImage}
    />
    ) : (
    <Text style={styles.icon}>
      {isComment
        ? "💬"
        : isLike
        ? "❤️"
        : isStoryReply
        ? "💬"
        : isFollow
        ? "👤"
        : "🔔"}
    </Text>
     )}
     </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.message}>
            {item.message}
          </Text>

          {isComment && item.commentText ? (
            <Text style={styles.comment}>
              "{item.commentText}"
            </Text>
          ) : null}

          {isStoryReply && item.replyText ? (
          <Text style={styles.comment}>
          "{item.replyText}"
          </Text>
          ) : null}

          {isLike ? (
            <Text style={styles.action}>
              Liked your Moment
            </Text>
          ) : null}

          <Text style={styles.time}>
            {item.isRead === false ? "New" : "Notification"}
          </Text>


            </View>
      </TouchableOpacity>

     {item.type === "followRequest" &&
  item.isRead === false && (
  <View style={{ flexDirection: "row", marginTop: 12 }}>
    <TouchableOpacity
      onPress={() => handleFollowRequest(item, "accepted")}
      style={{
        backgroundColor: "#23845B",
        paddingVertical: 9,
        paddingHorizontal: 18,
        borderRadius: 8,
        marginRight: 10,
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "bold" }}>
        Accept
      </Text>
    </TouchableOpacity>

    <TouchableOpacity
      onPress={() => handleFollowRequest(item, "rejected")}
      style={{
        backgroundColor: "#DC3545",
        paddingVertical: 9,
        paddingHorizontal: 18,
        borderRadius: 8,
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "bold" }}>
        Reject
      </Text>
    </TouchableOpacity>
  </View>
)}


    </View>
    );
  };

  return (
    <View style={styles.container}>

      <Text style={styles.title}>
        Notifications
      </Text>

      {notifications.length === 0 ? (
        <Text style={styles.empty}>
          No notifications yet
        </Text>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          showsVerticalScrollIndicator={false}
        />
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 50,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },

  notification: {
    flexDirection: "row",
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    backgroundColor: "#fff",
  },

  unread: {
    backgroundColor: "#f5f8ff",
  },

  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#eeeeee",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  icon: {
    fontSize: 24,
  },

 profileImage: {
  width: 50,
  height: 50,
  borderRadius: 25,
 },

  content: {
    flex: 1,
    justifyContent: "center",
  },

  message: {
    fontSize: 17,
    fontWeight: "600",
    color: "#111",
  },

  comment: {
    fontSize: 15,
    color: "#666",
    marginTop: 7,
    fontStyle: "italic",
  },

  action: {
    fontSize: 14,
    color: "#777",
    marginTop: 5,
  },

  time: {
    fontSize: 12,
    color: "#999",
    marginTop: 7,
  },

  empty: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
    color: "#777",
  },
});