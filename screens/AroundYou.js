import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import * as Location from "expo-location";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { db, auth } from "../firebase";

import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  getDoc,
  updateDoc,
  where,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

const COLORS = {
  background: "#F8F6F0",
  white: "#FFFFFF",
  green: "#244C3A",
  greenLight: "#EAF0E8",
  gold: "#B89555",
  text: "#302A25",
  muted: "#827970",
  border: "#E8E2D8",
};

export default function AroundYou({ navigation }) {
  const [people, setPeople] = useState([]);
  const [impacts, setImpacts] = useState([]);
  const [initiatives, setInitiatives] = useState([]);
  const [loading, setLoading] = useState(true);

const [selectedCity, setSelectedCity] = useState("");
const [cityInput, setCityInput] = useState("");
const [locationModalVisible, setLocationModalVisible] = useState(false);
const [savingLocation, setSavingLocation] = useState(false);

const [userCoordinates, setUserCoordinates] = useState(null);
const [locationPermission, setLocationPermission] = useState(false);
const [nearbyDiscoveryEnabled, setNearbyDiscoveryEnabled] = useState(false);

const [nearbyPeople, setNearbyPeople] = useState([]);
const [nearbyAreaName, setNearbyAreaName] = useState("");
const [nearbyLoading, setNearbyLoading] = useState(false);

  
useEffect(() => {
  let impactsLoaded = false;
  let initiativesLoaded = false;

  const updateLoading = () => {
    if (impactsLoaded && initiativesLoaded) {
      setLoading(false);
    }
  };

  const unsubscribeImpacts = onSnapshot(
    query(
      collection(db, "impacts"),
      orderBy("createdAt", "desc"),
      limit(10)
    ),
    (snapshot) => {
      setImpacts(
        snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
        }))
      );

      impactsLoaded = true;
      updateLoading();
    },
    (error) => {
      console.log("AROUND YOU IMPACTS ERROR:", error);
      impactsLoaded = true;
      updateLoading();
    }
  );

  const unsubscribeInitiatives = onSnapshot(
    query(
      collection(db, "initiatives"),
      limit(10)
    ),
    (snapshot) => {
      setInitiatives(
        snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
        }))
      );

      initiativesLoaded = true;
      updateLoading();
    },
    (error) => {
      console.log("AROUND YOU INITIATIVES ERROR:", error);
      initiativesLoaded = true;
      updateLoading();
    }
  );

  return () => {
    unsubscribeImpacts();
    unsubscribeInitiatives();
  };
}, []);


  useEffect(() => {
  const loadSavedCity = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    try {
      const userRef = doc(db, "users", currentUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const savedLocation = userSnap.data().location || "";
    
        setSelectedCity(savedLocation);
        setCityInput(savedLocation);
      }
    } catch (error) {
      console.log("LOAD USER LOCATION ERROR:", error);
    }
  };

  loadSavedCity();
}, []);

useEffect(() => {
  const loadNearbyProfile = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    try {
      const nearbyRef = doc(
        db,
        "nearbyProfiles",
        currentUser.uid
      );

      const nearbySnap = await getDoc(nearbyRef);

      if (nearbySnap.exists()) {
  const data = nearbySnap.data();

  setNearbyDiscoveryEnabled(data.enabled === true);
  setNearbyAreaName(data.areaName || "");
} else {
  setNearbyDiscoveryEnabled(false);
  setNearbyAreaName("");
}
    } catch (error) {
      console.log("LOAD NEARBY PROFILE ERROR:", error);
    }
  };

  loadNearbyProfile();
}, []);


const getUserLocation = async () => {
  try {
    const { status } =
      await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      setLocationPermission(false);

      Alert.alert(
        "Location Permission",
        "Please allow location access to discover people nearby."
      );

      return null;
    }

    setLocationPermission(true);

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error) {
    console.log("GET LOCATION ERROR:", error);

    Alert.alert("Location Error", "Unable to get your location.");

    return null;
  }
};

const toggleNearbyDiscovery = async () => {
  const currentUser = auth.currentUser;

  if (!currentUser || nearbyLoading) return;

  setNearbyLoading(true);

  try {
    if (nearbyDiscoveryEnabled) {
      await deleteDoc(
        doc(db, "nearbyProfiles", currentUser.uid)
      );

      await updateDoc(
        doc(db, "users", currentUser.uid),
        { nearbyDiscoveryEnabled: false }
      );

      setNearbyDiscoveryEnabled(false);
      setNearbyAreaName("");
      setUserCoordinates(null);
      setNearbyPeople([]);

      Alert.alert(
        "Nearby Discovery Disabled",
        "You are no longer visible in nearby discovery."
      );

      return;
    }

    if (!getCityGroupKey(selectedCity)) {
      Alert.alert(
        "Choose Your City",
        "Please choose your city before enabling Nearby Discovery."
      );
      return;
    }

    const coordinates = await getUserLocation();

    if (!coordinates) return;

    const addresses = await Location.reverseGeocodeAsync(coordinates);
    const address = addresses?.[0];

    const areaName =
      address?.district ||
      address?.city ||
      address?.subregion ||
      address?.region;

    if (!areaName) {
      Alert.alert(
        "Location Unavailable",
        "We couldn't identify your broad area. Please try again."
      );
      return;
    }

const cityGroupKey = getCityGroupKey(selectedCity);
    await setDoc(
      doc(db, "nearbyProfiles", currentUser.uid),
      {
        uid: currentUser.uid,
        enabled: true,
        areaName,
        cityGroupKey,
        updatedAt: serverTimestamp(),
      }
    );

    await updateDoc(
      doc(db, "users", currentUser.uid),
      { nearbyDiscoveryEnabled: true }
    );

    setNearbyDiscoveryEnabled(true);
    setNearbyAreaName(areaName);

    Alert.alert(
      "Nearby Discovery Enabled",
      `Your broad area (${areaName}) is now used for discovery. Your exact GPS coordinates are not saved.`
    );
  } catch (error) {
    console.log("TOGGLE DISCOVERY ERROR:", error);

    Alert.alert(
      "Error",
      "Unable to update nearby discovery. Please try again."
    );
  } finally {
    setNearbyLoading(false);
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


  

useEffect(() => {
  const cityGroupKey = getCityGroupKey(selectedCity);
  let isActive = true;

  if (!cityGroupKey) {
    setPeople([]);
    return () => {
      isActive = false;
    };
  }

  // Only users who explicitly enabled discovery.
  const discoverableQuery = query(
    collection(db, "nearbyProfiles"),
    where("enabled", "==", true),
    where("cityGroupKey", "==", cityGroupKey),
    limit(50)
  );

  const unsubscribe = onSnapshot(
    discoverableQuery,
    async (snapshot) => {
      try {
        const currentUid = auth.currentUser?.uid;

        const profiles = await Promise.all(
          snapshot.docs
            .filter((item) => item.id !== currentUid)
            .map(async (item) => {
              const profileSnap = await getDoc(
                doc(db, "users", item.id)
              );

              if (!profileSnap.exists()) return null;

              const userData = profileSnap.data();

              // Double-check the user's opt-in status.
              if (userData.nearbyDiscoveryEnabled !== true) {
                return null;
              }

              return {
                id: item.id,
                ...userData,
              };
            })
        );

        if (isActive) {
          setPeople(profiles.filter(Boolean));
        }
      } catch (error) {
        console.log("AROUND YOU DISCOVERY ERROR:", error);

        if (isActive) {
          setPeople([]);
        }
      }
    },
    (error) => {
      console.log("AROUND YOU DISCOVERY LISTENER ERROR:", error);

      if (isActive) {
        setPeople([]);
      }
    }
  );

  return () => {
    isActive = false;
    unsubscribe();
  };
}, [selectedCity]);


  useEffect(() => {
  if (!nearbyDiscoveryEnabled || !nearbyAreaName) {
    setNearbyPeople([]);
    return;
  }

  const nearbyQuery = query(
    collection(db, "nearbyProfiles"),
    where("enabled", "==", true),
    where("areaName", "==", nearbyAreaName),
    where("cityGroupKey", "==", getCityGroupKey(selectedCity)),
    limit(20)
  );

  const unsubscribe = onSnapshot(
    nearbyQuery,
    async (snapshot) => {
      try {
        const currentUid = auth.currentUser?.uid;

        const profiles = await Promise.all(
          snapshot.docs
            .filter((item) => item.id !== currentUid)
            .map(async (item) => {
              const profileSnap = await getDoc(
                doc(db, "users", item.id)
              );

              if (!profileSnap.exists()) return null;

              return {
                id: item.id,
                ...profileSnap.data(),
              };
            })
        );

        setNearbyPeople(profiles.filter(Boolean));
      } catch (error) {
        console.log("LOAD NEARBY PEOPLE ERROR:", error);
        setNearbyPeople([]);
      }
    },
    (error) => {
      console.log("NEARBY PEOPLE LISTENER ERROR:", error);
      setNearbyPeople([]);
    }
  );

  return () => unsubscribe();
}, [nearbyDiscoveryEnabled, nearbyAreaName, selectedCity]);

  const getName = (person) =>
    person.name ||
    person.userName ||
    person.displayName ||
    "Moments Member";

  const getPhoto = (person) =>
    person.photoURL ||
    person.userPhoto ||
    person.profileImage ||
    person.profilePhoto ||
    null;

  const peopleInSelectedCity = getCityGroupKey(selectedCity)
  ? people.filter(
      (person) =>
        person.cityGroupKey === getCityGroupKey(selectedCity)
    )
  : [];

  const formatDate = (timestamp) => {
    if (!timestamp) return "Recently";

    try {
      const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

      const days = Math.floor(
        (Date.now() - date.getTime()) / 86400000
      );

      if (days <= 0) return "Today";
      if (days === 1) return "Yesterday";
      if (days < 7) return `${days} days ago`;

      return date.toLocaleDateString();
    } catch {
      return "Recently";
    }
  };

  const openProfile = (person) => {
    navigation.navigate("UserProfile", {
      user: {
        ...person,
        id: person.id,
        uid: person.uid || person.id,
        name: getName(person),
        photoURL: getPhoto(person),
      },
    });
  };

  const openImpact = (impact) => {
    navigation.navigate("ImpactDetails", {
      impact,
      impactId: impact.id,
    });
  };

  const openInitiative = (initiative) => {
    navigation.navigate("InitiativeDetails", {
      initiative,
    });
  };

  const renderSectionHeader = (
    title,
    subtitle,
    icon,
    onSeeAll
  ) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeading}>
        <View style={styles.sectionIcon}>
          <Ionicons
            name={icon}
            size={21}
            color={COLORS.green}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>

      {onSeeAll ? (
        <TouchableOpacity
          onPress={onSeeAll}
          style={styles.seeAllButton}
          activeOpacity={0.7}
        >
          <Text style={styles.seeAllText}>See all</Text>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={COLORS.green}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const saveCity = async () => {
  const city = cityInput.trim();

  if (!city) {
    Alert.alert("Enter your city", "Please enter a city name.");
    return;
  }

  const currentUser = auth.currentUser;
  if (!currentUser) return;

  setSavingLocation(true);

  try {
  await updateDoc(doc(db, "users", currentUser.uid), {
  location: city,
  cityKey: normalizeCity(city),
  cityGroupKey: getCityGroupKey(city),
});

    setSelectedCity(city);
    setLocationModalVisible(false);
    Alert.alert("Success", "Your city has been updated!");
  } catch (error) {
    console.log("SAVE CITY ERROR:", error);
    Alert.alert("Error", "Unable to save your city. Please try again.");
  } finally {
    setSavingLocation(false);
  }
};

  if (loading) {

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={COLORS.green}
          />
          <Text style={styles.loadingText}>
            Discovering your community...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color={COLORS.green}
          />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Around You</Text>
          <Text style={styles.headerSubtitle}>
            Discover people doing good.
          </Text>
        </View>

        <View style={styles.headerLeaf}>
          <Ionicons
            name="leaf-outline"
            size={25}
            color={COLORS.green}
          />
        </View>
      </View>
    
      <TouchableOpacity
  onPress={() => {
    setCityInput(selectedCity);
    setLocationModalVisible(true);
  }}
  style={{
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 10,
    padding: 14,
    backgroundColor: "#F8F6F0",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  }}
>
  <Text style={{ color: COLORS.green, fontSize: 15 }}>
    📍 {selectedCity || "Choose your city"}
  </Text>
  <Text style={{ color: COLORS.green }}>Change</Text>
</TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HERO */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons
              name="earth-outline"
              size={31}
              color={COLORS.green}
            />
          </View>

          <Text style={styles.heroEyebrow}>
            YOUR COMMUNITY, YOUR IMPACT
          </Text>

          <Text style={styles.heroTitle}>
            Good things happen{"\n"}when we come together.
          </Text>

          <Text style={styles.heroDescription}>
            Meet inspiring people, discover meaningful
            activities, and celebrate positive actions.
          </Text>

          <View style={styles.heroFooter}>
            <Ionicons
              name="heart"
              size={17}
              color={COLORS.gold}
            />
            <Text style={styles.heroFooterText}>
              Small actions. Meaningful change.
            </Text>
          </View>
        </View>

       {/* LOCATION DISCOVERY */}
<View
  style={{
    marginHorizontal: 18,
    marginBottom: 20,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  }}
>
  <Text style={{
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.green,
  }}>
    Discover People Nearby
  </Text>

  <Text style={{
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 6,
  }}>
Your exact GPS location is never saved. Only your broad area is used for discovery.

  </Text>

  <Text style={{
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 14,
    lineHeight: 18,
  }}>
    Discovery is based on your broad locality, not an exact distance radius.
  </Text>

  <TouchableOpacity
    onPress={toggleNearbyDiscovery}
    disabled={nearbyLoading}
    style={{
      backgroundColor: COLORS.green,
      padding: 13,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 14,
    }}
  >
    <Text style={{
      color: COLORS.white,
      fontWeight: "700",
    }}>
    {nearbyLoading
  ? "Please wait..."
  : nearbyDiscoveryEnabled
  ? "Disable Nearby Discovery"
  : "Enable Nearby Discovery"}
    </Text>
  </TouchableOpacity>
</View>

        {/* PEOPLE */}
        {renderSectionHeader(
          "People Around You",
          "Meet members of Moments",
          "people-outline"
        )}

        {peopleInSelectedCity.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="people-outline"
              size={30}
              color={COLORS.green}
            />
           <Text style={styles.emptyTitle}>
         {selectedCity
         ? "Your community is growing"
         : "Choose your city"}
        </Text>

<Text style={styles.emptyText}>
  {selectedCity
    ? "New community members will appear here."
    : "Select your city to discover people around you."}
</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {peopleInSelectedCity.map((person) => (
              <TouchableOpacity
                key={person.id}
                style={styles.personCard}
                onPress={() => openProfile(person)}
                activeOpacity={0.85}
              >
                {getPhoto(person) ? (
                  <Image
                    source={{ uri: getPhoto(person) }}
                    style={styles.personAvatar}
                  />
                ) : (
                  <View style={styles.personAvatarPlaceholder}>
                    <Ionicons
                      name="person"
                      size={31}
                      color={COLORS.green}
                    />
                  </View>
                )}

                <Text
                  style={styles.personName}
                  numberOfLines={1}
                >
                  {getName(person)}
                </Text>

                <View style={styles.viewProfileButton}>
                  <Text style={styles.viewProfileText}>
                    View Profile
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* PEOPLE NEARBY */}
{renderSectionHeader(
  "People Nearby",
  "Meet members in your broad area",
  "location-outline"
)}

{!nearbyDiscoveryEnabled ? (
  <View style={styles.emptyCard}>
    <Ionicons
      name="location-outline"
      size={30}
      color={COLORS.green}
    />
    <Text style={styles.emptyTitle}>
      Enable Nearby Discovery
    </Text>
    <Text style={styles.emptyText}>
      Opt in to discover other Moments members nearby.
    </Text>
  </View>
) : nearbyPeople.length === 0 ? (
  <View style={styles.emptyCard}>
    <Ionicons
      name="people-outline"
      size={30}
      color={COLORS.green}
    />
    <Text style={styles.emptyTitle}>
      Your nearby community is growing
    </Text>
    <Text style={styles.emptyText}>
      No other members have enabled discovery in this area yet.
    </Text>
  </View>
) : (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.horizontalList}
  >
    {nearbyPeople.map((person) => (
      <TouchableOpacity
        key={person.id}
        style={styles.personCard}
        onPress={() => openProfile(person)}
        activeOpacity={0.85}
      >
        {getPhoto(person) ? (
          <Image
            source={{ uri: getPhoto(person) }}
            style={styles.personAvatar}
          />
        ) : (
          <View style={styles.personAvatarPlaceholder}>
            <Ionicons
              name="person"
              size={31}
              color={COLORS.green}
            />
          </View>
        )}

        <Text
          style={styles.personName}
          numberOfLines={1}
        >
          {getName(person)}
        </Text>

        <View style={styles.viewProfileButton}>
          <Text style={styles.viewProfileText}>
            View Profile
          </Text>
        </View>
      </TouchableOpacity>
    ))}
  </ScrollView>
)}

        {/* LOCAL ACTIVITIES */}
        {renderSectionHeader(
          "Local Activities",
          "Ideas that bring people together",
          "leaf-outline",
          () => navigation.navigate("MyInitiatives")
        )}

        {initiatives.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="leaf-outline"
              size={30}
              color={COLORS.green}
            />
            <Text style={styles.emptyTitle}>
              New opportunities are on the way
            </Text>
            <Text style={styles.emptyText}>
              Community initiatives will appear here.
            </Text>

            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() =>
                navigation.navigate("CreateInitiative")
              }
            >
              <Ionicons
                name="add"
                size={19}
                color={COLORS.green}
              />
              <Text style={styles.outlineButtonText}>
                Start an Initiative
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          initiatives.map((initiative) => (
            <TouchableOpacity
              key={initiative.id}
              style={styles.activityCard}
              onPress={() => openInitiative(initiative)}
              activeOpacity={0.85}
            >
              <View style={styles.activityIcon}>
                <Ionicons
                  name="leaf"
                  size={24}
                  color={COLORS.green}
                />
              </View>

              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>
                  {initiative.title ||
                    initiative.name ||
                    "Community Initiative"}
                </Text>

                <Text style={styles.activityDescription}>
                  {initiative.description ||
                    "Join a meaningful community activity."}
                </Text>

                <View style={styles.activityMeta}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color={COLORS.gold}
                  />
                  <Text style={styles.activityMetaText}>
                    {initiative.location || "Community"}
                  </Text>
                </View>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={COLORS.gold}
              />
            </TouchableOpacity>
          ))
        )}

        {/* IMPACT STORIES */}
        {renderSectionHeader(
          "Impact Around You",
          "Real people. Positive actions.",
          "heart-outline",
          () => navigation.navigate("CommunityStories")
        )}

        {impacts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="heart-outline"
              size={30}
              color={COLORS.green}
            />
            <Text style={styles.emptyTitle}>
              Be the first to inspire
            </Text>
            <Text style={styles.emptyText}>
              Share a good action with the Moments community.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() =>
                navigation.navigate("CreateImpact")
              }
            >
              <Ionicons
                name="add"
                size={19}
                color={COLORS.white}
              />
              <Text style={styles.primaryButtonText}>
                Create Impact
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          impacts.map((impact) => (
            <TouchableOpacity
              key={impact.id}
              style={styles.impactCard}
              onPress={() => openImpact(impact)}
              activeOpacity={0.9}
            >
              <View style={styles.impactHeader}>
                <View style={styles.impactIcon}>
                  <Ionicons
                    name="heart"
                    size={19}
                    color={COLORS.green}
                  />
                </View>

                <View style={styles.impactHeaderText}>
                  <Text style={styles.impactMember}>
                    {impact.userName || "Moments Member"}
                  </Text>
                  <Text style={styles.impactDate}>
                    {formatDate(impact.createdAt)}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={21}
                  color={COLORS.gold}
                />
              </View>

              {impact.category ? (
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>
                    {impact.category}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.impactTitle}>
                {impact.action || "A positive action"}
              </Text>

              {impact.story ? (
                <Text
                  style={styles.impactDescription}
                  numberOfLines={3}
                >
                  {impact.story}
                </Text>
              ) : null}

              {typeof impact.imageUrl === "string" &&
              impact.imageUrl.trim().length > 0 ? (
                <Image
                  source={{ uri: impact.imageUrl.trim() }}
                  style={styles.impactImage}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.impactMeta}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="location-outline"
                    size={17}
                    color={COLORS.gold}
                  />
                  <Text style={styles.metaText}>
                    {impact.location || "Community"}
                  </Text>
                </View>

                <View style={styles.metaItem}>
                  <Ionicons
                    name="people-outline"
                    size={17}
                    color={COLORS.green}
                  />
                  <Text style={styles.metaText}>
                    {impact.peopleHelped || 0} helped
                  </Text>
                </View>
              </View>

              <View style={styles.impactFooter}>
                <Ionicons
                  name="heart"
                  size={17}
                  color={COLORS.gold}
                />
                <Text style={styles.impactFooterText}>
                  Inspiring positive change
                </Text>
                <Text style={styles.viewStoryText}>
                  View Story
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* CREATE */}
        <View style={styles.bottomCard}>
          <Text style={styles.bottomTitle}>
            Have something good to share?
          </Text>
          <Text style={styles.bottomDescription}>
            Your actions might inspire someone else.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              navigation.navigate("CreateImpact")
            }
            activeOpacity={0.85}
          >
            <Ionicons
              name="heart"
              size={19}
              color={COLORS.white}
            />
            <Text style={styles.primaryButtonText}>
              Share Your Impact
            </Text>
          </TouchableOpacity>
        </View>
           </ScrollView>

      {/* CITY SELECTION MODAL */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 22,
          }}
        >
          <View
            style={{
              backgroundColor: COLORS.white,
              padding: 22,
              borderRadius: 22,
            }}
          >
            <Text
              style={{
                fontSize: 21,
                fontWeight: "800",
                color: COLORS.green,
                marginBottom: 8,
              }}
            >
              Choose Your City
            </Text>

            <Text
              style={{
                fontSize: 13,
                color: COLORS.muted,
                marginBottom: 18,
              }}
            >
              Enter your city to discover your community.
            </Text>

            <TextInput
              value={cityInput}
              onChangeText={setCityInput}
              placeholder="Enter city name"
              placeholderTextColor={COLORS.muted}
              style={{
                borderWidth: 1,
                borderColor: COLORS.border,
                borderRadius: 12,
                padding: 14,
                color: COLORS.text,
                fontSize: 15,
                marginBottom: 18,
              }}
            />

            <TouchableOpacity
              onPress={saveCity}
              disabled={savingLocation}
              style={{
                backgroundColor: COLORS.green,
                padding: 14,
                borderRadius: 12,
                alignItems: "center",
              }}
            >
              {savingLocation ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text
                  style={{
                    color: COLORS.white,
                    fontWeight: "800",
                    fontSize: 15,
                  }}
                >
                  Save City
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setLocationModalVisible(false)}
              style={{
                padding: 12,
                alignItems: "center",
                marginTop: 6,
              }}
            >
              <Text style={{ color: COLORS.muted }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.muted,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 15,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFF3EC",
  },

  headerText: {
    flex: 1,
    marginLeft: 14,
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: "800",
    color: COLORS.green,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  headerLeaf: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    paddingTop: 17,
    paddingBottom: 40,
  },

  heroCard: {
    marginHorizontal: 16,
    marginBottom: 27,
    padding: 22,
    borderRadius: 26,
    backgroundColor: "#EAF0E8",
    borderWidth: 1,
    borderColor: "#D6E0D3",
  },

  heroIcon: {
    width: 57,
    height: 57,
    borderRadius: 29,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },

  heroEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: COLORS.gold,
    marginBottom: 9,
  },

  heroTitle: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "800",
    color: COLORS.green,
  },

  heroDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: "#68746A",
    marginTop: 10,
  },

  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 17,
  },

  heroFooterText: {
    marginLeft: 7,
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.green,
  },

  sectionHeader: {
    marginHorizontal: 17,
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  sectionIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: COLORS.greenLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.text,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 8,
  },

  seeAllText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.green,
  },

  horizontalList: {
    paddingHorizontal: 16,
    paddingBottom: 25,
  },

  personCard: {
    width: 140,
    alignItems: "center",
    padding: 14,
    marginRight: 12,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  personAvatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.greenLight,
    borderWidth: 2,
    borderColor: "#DCE7D9",
  },

  personAvatarPlaceholder: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },

  personName: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 10,
    maxWidth: 115,
  },

  viewProfileButton: {
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: COLORS.greenLight,
  },

  viewProfileText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.green,
  },

  emptyCard: {
    marginHorizontal: 16,
    marginBottom: 26,
    padding: 23,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.text,
    textAlign: "center",
    marginTop: 12,
  },

  emptyText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 6,
  },

  outlineButton: {
    marginTop: 15,
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  outlineButtonText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.green,
  },

  activityCard: {
    marginHorizontal: 16,
    marginBottom: 11,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },

  activityContent: {
    flex: 1,
    marginHorizontal: 12,
  },

  activityTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
  },

  activityDescription: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.muted,
    marginTop: 4,
  },

  activityMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
  },

  activityMetaText: {
    fontSize: 11,
    color: COLORS.muted,
    marginLeft: 4,
  },

  impactCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 16,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },

  impactHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  impactIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.greenLight,
    alignItems: "center",
    justifyContent: "center",
  },

  impactHeaderText: {
    flex: 1,
    marginLeft: 11,
  },

  impactMember: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
  },

  impactDate: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  categoryBadge: {
    alignSelf: "flex-start",
    marginTop: 15,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: "#D8E3D5",
  },

  categoryText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.green,
  },

  impactTitle: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 13,
  },

  impactDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    marginTop: 7,
  },

  impactImage: {
    width: "100%",
    height: 190,
    borderRadius: 17,
    marginTop: 13,
    backgroundColor: COLORS.greenLight,
  },

  impactMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 15,
  },

  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 18,
    marginBottom: 5,
  },

  metaText: {
    fontSize: 11,
    color: COLORS.muted,
    marginLeft: 5,
  },

  impactFooter: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 12,
    paddingTop: 13,
  },

  impactFooterText: {
    flex: 1,
    marginLeft: 7,
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.muted,
  },

  viewStoryText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.green,
  },

  primaryButton: {
    marginTop: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderRadius: 23,
    backgroundColor: COLORS.green,
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.white,
    marginLeft: 7,
  },

  bottomCard: {
    marginHorizontal: 16,
    marginTop: 7,
    padding: 23,
    alignItems: "center",
    borderRadius: 25,
    backgroundColor: "#F0EADB",
    borderWidth: 1,
    borderColor: "#E1D7C3",
  },

  bottomTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.green,
    textAlign: "center",
  },

  bottomDescription: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 7,
  },
});