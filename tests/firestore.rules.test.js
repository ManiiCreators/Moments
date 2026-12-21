
const fs = require("fs");
const path = require("path");

const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");

const {
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  Timestamp,
} = require("firebase/firestore");

const PROJECT_ID = "moments-7c821";


async function expectDenied(label, operation) {
  try {
    await assertFails(operation);
    console.log(`PASS: ${label}`);
  } catch (error) {
    if (
      error.message?.includes(
        "Expected request to fail, but it succeeded"
      )
    ) {
      throw new Error(`SECURITY GAP: ${label}`);
    }

    throw error;
  }
}


async function main() {
  
const rules = fs.readFileSync(
  path.resolve(__dirname, "../firestore.rules.audit"),
  "utf8"
);

console.log("Loaded audit rules:", rules.length, "characters");

  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: "127.0.0.1",
      port: 8085,
      rules,
    },
  });

  await testEnv.clearFirestore();

  try {
    // Seed test documents without applying security rules.
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();

      await setDoc(doc(db, "users", "user-B"), {
      uid: "user-B",
      name: "Test User B",
      email: "userB@example.com",
      bio: "Private test profile",
      followers: [],
      following: [],
      });

      await setDoc(doc(db, "users", "user-D"), {
  uid: "user-D",
  name: "Test User D",
  email: "userD@example.com",
  isPrivate: true,
  followers: [],
  following: [],
});

await setDoc(doc(db, "users", "user-E"), {
  uid: "user-E",
  name: "Test User E",
  isPrivate: false,
  followers: [],
  following: [],
});


// Seed publicProfiles with matching privacy settings.
await setDoc(doc(db, "publicProfiles", "user-B"), {
  uid: "user-B",
  name: "Test User B",
  username: "userb",
  bio: "Private test profile",
  photoURL: "",
  coverURL: "",
  isPrivate: true,
  createdAt: Timestamp.now(),
});

await setDoc(doc(db, "publicProfiles", "user-D"), {
  uid: "user-D",
  name: "Test User D",
  username: "userd",
  bio: "",
  photoURL: "",
  coverURL: "",
  isPrivate: true,
  createdAt: Timestamp.now(),
});

await setDoc(doc(db, "publicProfiles", "user-E"), {
  uid: "user-E",
  name: "Test User E",
  username: "usere",
  bio: "",
  photoURL: "",
  coverURL: "",
  isPrivate: false,
  createdAt: Timestamp.now(),
});


      // Accepted follow relationship: User C follows User B
await setDoc(
  doc(db, "followRelationships", "user-C_user-B"),
  {
    requesterId: "user-C",
    recipientId: "user-B",
    status: "accepted",
  }
);

// User B's protected post
await setDoc(doc(db, "posts", "private-post-B"), {
  userId: "user-B",
  visibility: "followers",
  text: "Private test post",
  likes: 0,
  likedBy: [],
  savedBy: [],
  comments: 0,
});

// User B's protected story
await setDoc(doc(db, "stories", "private-story-B"), {
  uid: "user-B",
  visibility: "followers",
  text: "Private test story",
});


// User E's public story
await setDoc(doc(db, "stories", "public-story-E"), {
  uid: "user-E",
  visibility: "public",
  text: "Public test story",
});


     await setDoc(doc(db, "chats", "user-A_user-B"), {
  participants: ["user-A", "user-B"],
  lastMessage: "Hello",
  lastMessageAt: Timestamp.now(),
  userName: "User A",
  userPhotoURL: "",
});

      await setDoc(
        doc(db, "chats", "user-A_user-B", "messages", "message-1"),
        {
          text: "Hello",
          senderId: "user-A",
          status: "sent",
        }
      );
    });

    const unauthenticatedDb =
      testEnv.unauthenticatedContext().firestore();

    const userADb =
      testEnv.authenticatedContext("user-A").firestore();

    const userBDb =
      testEnv.authenticatedContext("user-B").firestore();

    const userCDb =
      testEnv.authenticatedContext("user-C").firestore();

      const userDDb =
  testEnv.authenticatedContext("user-D").firestore();


// ==========================================
// SAVED MOMENTS SECURITY TESTS
// ==========================================

const userASavedRef = doc(
  userADb,
  "users",
  "user-A",
  "savedPosts",
  "test-post-1"
);

// User A can create their own saved reference.
await assertSucceeds(
  setDoc(userASavedRef, {
    postId: "test-post-1",
    savedAt: Timestamp.now(),
  })
);

console.log("PASS: User can save their own reference.");

// User A can read their own saved reference.
await assertSucceeds(getDoc(userASavedRef));

console.log("PASS: User can read their own saved reference.");

// User B cannot read User A's saved reference.
await expectDenied(
  "Another user cannot read saved references.",
  getDoc(
    doc(
      userBDb,
      "users",
      "user-A",
      "savedPosts",
      "test-post-1"
    )
  )
);

// User B cannot create a reference under User A's account.
await expectDenied(
  "Another user cannot create saved references for someone else.",
  setDoc(
    doc(
      userBDb,
      "users",
      "user-A",
      "savedPosts",
      "fake-post"
    ),
    {
      postId: "fake-post",
      savedAt: Timestamp.now(),
    }
  )
);

// User A can delete their own saved reference.
await assertSucceeds(deleteDoc(userASavedRef));

console.log("PASS: User can delete their own saved reference.");



    // ==========================================
    // FOLLOW RELATIONSHIP TESTS
    // ==========================================

    // User A can follow public User B.
    await assertSucceeds(
      setDoc(
        doc(userADb, "followRelationships", "user-A_user-E"),
        {
          requesterId: "user-A",
          recipientId: "user-E",
          status: "accepted",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }
      )
    );

    console.log("PASS: Public follow is accepted.");

    // User A cannot directly follow private User D.
    await expectDenied(
      "Private account cannot receive an accepted relationship directly.",
      setDoc(
        doc(userADb, "followRelationships", "user-A_user-D"),
        {
          requesterId: "user-A",
          recipientId: "user-D",
          status: "accepted",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }
      )
    );

    // User A can send a pending request to private User D.
    await assertSucceeds(
      setDoc(
        doc(userADb, "followRelationships", "user-A_user-D"),
        {
          requesterId: "user-A",
          recipientId: "user-D",
          status: "pending",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }
      )
    );

    console.log("PASS: Private follow request created.");

    // User D can approve User A's request.
    await assertSucceeds(
      updateDoc(
        doc(userDDb, "followRelationships", "user-A_user-D"),
        {
          status: "accepted",
          updatedAt: Timestamp.now(),
        }
      )
    );

    console.log("PASS: Recipient can approve a request.");

    // User A cannot approve their own request.
    await expectDenied(
      "Requester cannot approve their own request.",
      updateDoc(
        doc(userADb, "followRelationships", "user-A_user-D"),
        {
          status: "accepted",
          updatedAt: Timestamp.now(),
        }
      )
    );


    // ORIGINAL PROFILE TESTS

    await assertFails(
      getDoc(doc(unauthenticatedDb, "users", "sample-user"))
    );
    console.log("PASS: Unauthenticated profile read is denied.");

   await assertFails(
  getDoc(doc(userADb, "users", "user-B"))
);
console.log("PASS: Other users cannot read private user documents.");

// PUBLIC PROFILE SEARCH QUERY TEST

/*const publicProfilesQuery = query(
  collection(userADb, "publicProfiles"),
  where("isPrivate", "==", false)
);*/


// SINGLE PUBLIC PROFILE READ TEST

await assertSucceeds(
  getDoc(doc(userADb, "publicProfiles", "user-E"))
);

console.log("PASS: Single public profile can be read.");



    // PROFILE PRIVACY TESTS

// Another user must not read private user documents.
await expectDenied(
  "User A cannot read User B's private user document.",
  getDoc(doc(userADb, "users", "user-B"))
);

console.log("PASS: Other users cannot read private user documents.");

// Another user must not change the profile owner's name.
await expectDenied(
  "User A cannot change User B's name.",
  updateDoc(
    doc(userADb, "users", "user-B"),
    { name: "Unauthorized Name" }
  )
);

// Another user must not change the profile owner's email.
await expectDenied(
  "User A cannot change User B's email.",
  updateDoc(
    doc(userADb, "users", "user-B"),
    { email: "hacked@example.com" }
  )
);

// Legitimate follow operation.
await assertSucceeds(
  updateDoc(
    doc(userADb, "users", "user-B"),
    { followers: ["user-A"] }
  )
);

console.log(
  "PASS: User A can follow User B."
);

// PRIVATE POST ACCESS
await expectDenied(
  "Stranger cannot read private post.",
  getDoc(doc(userADb, "posts", "private-post-B"))
);

await assertSucceeds(
  getDoc(doc(userCDb, "posts", "private-post-B"))
);

console.log("PASS: Approved follower can read private post.");

// PRIVATE STORY ACCESS
// ==========================================
// STORIES SECURITY TESTS
// ==========================================

// Owner can read their own story.
await assertSucceeds(
  getDoc(doc(userBDb, "stories", "private-story-B"))
);

console.log("PASS: Owner can read their own story.");

// Stranger cannot read private story.
await expectDenied(
  "Stranger cannot read private story.",
  getDoc(doc(userADb, "stories", "private-story-B"))
);

// Accepted follower can read private story.
await assertSucceeds(
  getDoc(doc(userCDb, "stories", "private-story-B"))
);

console.log("PASS: Approved follower can read private story.");

// Authenticated user can read public story.
await assertSucceeds(
  getDoc(doc(userADb, "stories", "public-story-E"))
);

console.log("PASS: Authenticated user can read public story.");

// Test the exact public-story query pattern.
const publicStoriesQuery = query(
  collection(userADb, "stories"),
  where("uid", "==", "user-E"),
  where("visibility", "==", "public")
);

await assertSucceeds(getDocs(publicStoriesQuery));

console.log("PASS: Public story query is permitted.");

// Broad public-story query is not supported by the current rules.
await expectDenied(
  "Public story query without author UID is denied.",
  getDocs(
    query(
      collection(userADb, "stories"),
      where("visibility", "==", "public")
    )
  )
);


// Test the current broad collection query.
/*await expectDenied(
  "Broad Stories collection query is denied when it can include private stories.",
  getDocs(collection(userADb, "stories"))
);*/


// ==========================================
// PRIVACY SETTINGS BATCH TESTS
// ==========================================

// Owner must be able to update both privacy documents together.
const privacyBatch = writeBatch(userBDb);

privacyBatch.update(doc(userBDb, "users", "user-B"), {
  isPrivate: false,
});

privacyBatch.update(
  doc(userBDb, "publicProfiles", "user-B"),
  {
    isPrivate: false,
  }
);

await assertSucceeds(privacyBatch.commit());

console.log("PASS: Owner can update both privacy documents together.");

// Verify both documents contain the same privacy preference.
const updatedUserSnap = await getDoc(
  doc(userBDb, "users", "user-B")
);

const updatedPublicProfileSnap = await getDoc(
  doc(userBDb, "publicProfiles", "user-B")
);

if (
  updatedUserSnap.data().isPrivate !== false ||
  updatedPublicProfileSnap.data().isPrivate !== false
) {
  throw new Error("Privacy settings are inconsistent.");
}

console.log("PASS: Both privacy documents have matching settings.");

// Another user must not change either privacy document.
const unauthorizedPrivacyBatch = writeBatch(userADb);

unauthorizedPrivacyBatch.update(
  doc(userADb, "users", "user-B"),
  { isPrivate: true }
);

unauthorizedPrivacyBatch.update(
  doc(userADb, "publicProfiles", "user-B"),
  { isPrivate: true }
);

await expectDenied(
  "Another user cannot change someone else's privacy settings.",
  unauthorizedPrivacyBatch.commit()
);



    // ==========================================
    // BLOCK SECURITY TESTS
    // ==========================================

    const blockRef = doc(
      userADb,
      "blocks",
      "user-A",
      "blockedUsers",
      "user-B"
    );

    // User A can block User B.
    await assertSucceeds(
      setDoc(blockRef, {
        createdAt: Timestamp.now(),
      })
    );

    console.log("PASS: User A can block User B.");

    // User A can read their own blocked-user record.
    await assertSucceeds(
      getDoc(blockRef)
    );

    console.log("PASS: Blocker can read their own block record.");


    // BLOCKED PROFILE ACCESS TESTS

    // User A must not read User B's profile after blocking.
    await expectDenied(
      "User A cannot read User B's profile after blocking.",
      getDoc(doc(userADb, "users", "user-B"))
    );

    // Blocking must also prevent access in the reverse direction.
    await expectDenied(
      "User B cannot read User A's profile after being blocked.",
      getDoc(doc(userBDb, "users", "user-A"))
    );

    // A blocked relationship must prevent unfollow/follow changes.
    await expectDenied(
      "Blocked users cannot change their follow relationship.",
      updateDoc(
        doc(userADb, "users", "user-B"),
        { followers: [] }
      )
    );


    // User B cannot read User A's block record.
    await expectDenied(
      "User B cannot read User A's block record.",
      getDoc(
        doc(
          userBDb,
          "blocks",
          "user-A",
          "blockedUsers",
          "user-B"
        )
      )
    );

    // User A cannot block themselves.
    await expectDenied(
      "User A cannot block themselves.",
      setDoc(
        doc(
          userADb,
          "blocks",
          "user-A",
          "blockedUsers",
          "user-A"
        ),
        {
          createdAt: Timestamp.now(),
        }
      )
    );

    // User A cannot create a block under User B's UID.
    await expectDenied(
      "User A cannot create a block under User B's UID.",
      setDoc(
        doc(
          userADb,
          "blocks",
          "user-B",
          "blockedUsers",
          "user-C"
        ),
        {
          createdAt: Timestamp.now(),
        }
      )
    );

    // Extra fields are not allowed.
    await expectDenied(
      "Block record cannot contain unauthorized fields.",
      setDoc(
        doc(
          userADb,
          "blocks",
          "user-A",
          "blockedUsers",
          "user-C"
        ),
        {
          createdAt: Timestamp.now(),
          isAdmin: true,
        }
      )
    );

    // Existing block records cannot be edited.
    await expectDenied(
      "Blocker cannot edit an existing block record.",
      updateDoc(blockRef, {
        createdAt: Timestamp.now(),
      })
    );

    // Another user cannot unblock User B on behalf of User A.
    await expectDenied(
      "User B cannot delete User A's block record.",
      deleteDoc(
        doc(
          userBDb,
          "blocks",
          "user-A",
          "blockedUsers",
          "user-B"
        )
      )
    );

    // User A can unblock User B.
    await assertSucceeds(
      deleteDoc(blockRef)
    );

    console.log("PASS: Blocker can unblock User B.");


    // CHAT READ TESTS

    await assertSucceeds(
      getDoc(doc(userADb, "chats", "user-A_user-B"))
    );
    console.log("PASS: Chat participant can read their chat.");

    await expectDenied(
      "Non-participant cannot read another chat.",
      getDoc(doc(userCDb, "chats", "user-A_user-B"))
    );

    // LEGITIMATE CHAT CREATION TEST

await assertSucceeds(
  setDoc(doc(userADb, "chats", "user-A_user-D"), {
    participants: ["user-A", "user-D"],
    lastMessage: "Hello",
    lastMessageAt: Timestamp.now(),
    userName: "User A",
    userPhotoURL: "",
  })
);

console.log("PASS: User A can create a legitimate one-to-one chat.");

// UNAUTHORIZED CHAT CREATION TEST

await expectDenied(
  "User A cannot create a chat without being a participant.",
  setDoc(doc(userADb, "chats", "user-B_user-C"), {
    participants: ["user-B", "user-C"],
    lastMessage: "Hello",
    lastMessageAt: Timestamp.now(),
    userName: "User A",
    userPhotoURL: "",
  })
);

// DUPLICATE PARTICIPANT TEST

await expectDenied(
  "User A cannot create a chat with duplicate participants.",
  setDoc(doc(userADb, "chats", "user-A_user-A"), {
    participants: ["user-A", "user-A"],
    lastMessage: "Hello",
    lastMessageAt: Timestamp.now(),
    userName: "User A",
    userPhotoURL: "",
  })
);

// EXTRA FIELD CHAT CREATION TEST

await expectDenied(
  "User A cannot create a chat with unauthorized extra fields.",
  setDoc(doc(userADb, "chats", "user-A_user-E"), {
    participants: ["user-A", "user-E"],
    lastMessage: "Hello",
    lastMessageAt: Timestamp.now(),
    userName: "User A",
    userPhotoURL: "",
    isAdmin: true,
  })
);

// NON-PARTICIPANT CHAT UPDATE TEST

await expectDenied(
  "User C cannot update another chat's details.",
  updateDoc(
    doc(userCDb, "chats", "user-A_user-B"),
    {
      lastMessage: "Unauthorized message",
    }
  )
);

// CHAT DELETION TEST

await expectDenied(
  "User A cannot delete the chat.",
  deleteDoc(doc(userADb, "chats", "user-A_user-B"))
);
   
   // LEGITIMATE MESSAGE TEST
const validMessageId = `valid-message-${Date.now()}`;
await assertSucceeds(
  setDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
      validMessageId
    ),
    {
      text: "Hello!",
      senderId: "user-A",
      createdAt: Timestamp.now(),
      status: "sent",
      replyTo: null,
    }
  )
);

console.log("PASS: User A can send a legitimate message."); 

// LEGITIMATE MESSAGE REPLY TEST

await assertSucceeds(
  setDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
      `reply-${Date.now()}`
    ),
    {
      text: "Thanks for your message!",
      senderId: "user-A",
      createdAt: Timestamp.now(),
      status: "sent",
      replyTo: {
        messageId: "message-1",
        text: "Hello",
        senderId: "user-A",
      },
    }
  )
);

console.log("PASS: User A can send a reply to a message.");

// INVALID REPLY TEST

await expectDenied(
  "User A cannot send a reply with an invalid replyTo value.",
  setDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
      `invalid-reply-${Date.now()}`
    ),
    {
      text: "Invalid reply",
      senderId: "user-A",
      createdAt: Timestamp.now(),
      status: "sent",
      replyTo: "not-a-valid-reply-object",
    }
  )
);

// SENDER CANNOT MARK OWN MESSAGE AS DELIVERED

await expectDenied(
  "User A cannot mark their own message as delivered.",
  updateDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    ),
    { status: "delivered" }
  )
);

// REPLY SENDER IMPERSONATION TEST

await expectDenied(
  "User A cannot create a reply pretending User C sent the original message.",
  setDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
      `fake-reply-${Date.now()}`
    ),
    {
      text: "Fake reply",
      senderId: "user-A",
      createdAt: Timestamp.now(),
      status: "sent",
      replyTo: {
        messageId: "message-1",
        text: "Hello",
        senderId: "user-C",
      },
    }
  )
);

// LEGITIMATE CHAT UPDATE TEST

await assertSucceeds(
  updateDoc(
    doc(userADb, "chats", "user-A_user-B"),
    {
      lastMessage: "Updated message",
      lastMessageAt: Timestamp.now(),
    }
  )
);

console.log("PASS: Chat participant can update chat details.");

await assertSucceeds(
  deleteDoc(
    doc(
      userADb,
      "chats",
      "user-A_user-B",
      "messages",
       validMessageId    )
  )
);

console.log("PASS: Sender can delete their own message.");

    // MESSAGE SENDER TEST

    await expectDenied(
      "User A cannot send a message pretending to be User B.",
      setDoc(
        doc(userADb, "chats", "user-A_user-B", "messages", "spoofed"),
        {
          text: "Fake sender",
          senderId: "user-B",
          status: "sent",
        }
      )
    );

    // CHAT MEMBERSHIP TEST

    await expectDenied(
      "User A cannot add User C to an existing chat.",
      updateDoc(doc(userADb, "chats", "user-A_user-B"), {
        participants: ["user-A", "user-B", "user-C"],
      })
    );

    // MESSAGE EDIT TEST

    await expectDenied(
      "User A cannot edit an existing message.",
      updateDoc(
        doc(userADb, "chats", "user-A_user-B", "messages", "message-1"),
        { text: "Edited message" }
      )
    );

    // MESSAGE DELETION TEST

await expectDenied(
  "User B cannot delete User A's message.",
  deleteDoc(
    doc(
      userBDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    )
  )
);



// NON-PARTICIPANT MESSAGE DELETION TEST

await expectDenied(
  "User C cannot delete a message from another chat.",
  deleteDoc(
    doc(
      userCDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    )
  )
);

// NON-PARTICIPANT CANNOT HIDE MESSAGE

await expectDenied(
  "User C cannot hide another user's message.",
  updateDoc(
    doc(
      userCDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    ),
    { deletedFor: ["user-C"] }
  )
);

// DELIVERY STATUS TEST

await assertSucceeds(
  updateDoc(
    doc(
      userBDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    ),
    { status: "delivered" }
  )
);

// INVALID DELIVERY STATUS TEST

await expectDenied(
  "User B cannot set an invalid message status.",
  updateDoc(
    doc(
      userBDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    ),
    { status: "admin" }
  )
);

// UNAUTHORIZED DELETE-FOR-ME TEST

// DELETE FOR ME TEST

await assertSucceeds(
  updateDoc(
    doc(
      userBDb,
      "chats",
      "user-A_user-B",
      "messages",
      "message-1"
    ),
    { deletedFor: ["user-B"] }
  )
);

console.log(
  "PASS: User B can hide User A's message for themselves."
);

console.log(
  "PASS: Recipient can update delivery status under current rules."
);

  } finally {
    await testEnv.cleanup();
  }
}

main().catch((error) => {
  console.error("TEST FAILED:", error);
  process.exitCode = 1;
});
