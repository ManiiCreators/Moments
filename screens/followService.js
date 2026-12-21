
import { auth, db } from "../firebase";
import {
  doc,
  collection,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

export async function followUser(targetUserId) {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("Please log in to continue.");
  }

  if (!targetUserId || currentUser.uid === targetUserId) {
    throw new Error("You cannot follow yourself.");
  }

  const requesterId = currentUser.uid;
  const relationshipId = `${requesterId}_${targetUserId}`;

  const recipientRef = doc(
  db,
  "publicProfiles",
  targetUserId
);
  const relationshipRef = doc(
    db,
    "followRelationships",
    relationshipId
  );

  const notificationRef = doc(
  collection(db, "Notification")
);

  return runTransaction(db, async (transaction) => {
   const [recipientSnap, relationshipSnap] = await Promise.all([
  transaction.get(recipientRef),
  transaction.get(relationshipRef),
]);

    if (!recipientSnap.exists()) {
      throw new Error("User profile not found.");
    }

    const recipientData = recipientSnap.data();

    if (typeof recipientData.isPrivate !== "boolean") {
      throw new Error("Account privacy settings are unavailable.");
    }

    if (relationshipSnap.exists()) {
      const status = relationshipSnap.data().status;

      if (status === "accepted") {
        return { status: "already_following" };
      }

      if (status === "pending") {
        return { status: "request_pending" };
      }

      if (status === "rejected") {
  const rejectedAt = relationshipSnap.data().updatedAt;
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  if (
    !rejectedAt ||
    Date.now() - rejectedAt.toMillis() < thirtyDays
  ) {
    throw new Error(
      "Your previous request was rejected. Please wait 30 days before trying again."
    );
  }

  if (recipientData.isPrivate !== true) {
    throw new Error("Account privacy settings have changed.");
  }

  transaction.update(relationshipRef, {
    status: "pending",
    updatedAt: serverTimestamp(),
  });

  transaction.set(notificationRef, {
    userId: targetUserId,
    senderId: requesterId,
    type: "followRequest",
    message: "sent you a follow request.",
    isRead: false,
    createdAt: serverTimestamp(),
  });

  return { status: "pending" };
}

      throw new Error("Invalid follow relationship.");
    }

    const isPrivate = recipientData.isPrivate;

    const relationshipData = {
      requesterId,
      recipientId: targetUserId,
      status: isPrivate ? "pending" : "accepted",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    transaction.set(relationshipRef, relationshipData);

if (isPrivate) {
  transaction.set(notificationRef, {
    userId: targetUserId,
    senderId: requesterId,
    type: "followRequest",
    message: "sent you a follow request.",
    isRead: false,
    createdAt: serverTimestamp(),
  });
}

    return {
      status: isPrivate ? "pending" : "accepted",
    };
  });
}
