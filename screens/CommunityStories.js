import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import {
  collection,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";


export default function CommunityStories({ navigation }) {

  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);


  // ==========================================
  // LOAD COMMUNITY IMPACT STORIES
  // ==========================================

  useEffect(() => {

    const impactsQuery = query(
      collection(db, "impacts"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      impactsQuery,

      (snapshot) => {

        const loadedStories = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setStories(loadedStories);
        setLoading(false);
        setRefreshing(false);

      },

      (error) => {

        console.log(
          "COMMUNITY STORIES ERROR:",
          error
        );

        setLoading(false);
        setRefreshing(false);

      }
    );

    return unsubscribe;

  }, []);


  // ==========================================
  // REFRESH
  // ==========================================

  const handleRefresh = () => {

    setRefreshing(true);

    // Firestore's real-time listener will
    // update the feed automatically.
    setTimeout(() => {
      setRefreshing(false);
    }, 800);

  };


  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (timestamp) => {

    if (!timestamp) {
      return "Recently";
    }

    try {

      const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

      const now = new Date();

      const difference =
        now.getTime() - date.getTime();

      const minutes = Math.floor(
        difference / 60000
      );

      if (minutes < 1) {
        return "Just now";
      }

      if (minutes < 60) {
        return `${minutes}m ago`;
      }

      const hours = Math.floor(
        minutes / 60
      );

      if (hours < 24) {
        return `${hours}h ago`;
      }

      const days = Math.floor(
        hours / 24
      );

      if (days < 7) {
        return `${days}d ago`;
      }

      return date.toLocaleDateString();

    } catch (error) {

      return "Recently";

    }

  };


  // ==========================================
  // OPEN IMPACT DETAILS
  // ==========================================

  const openImpact = (impact) => {

    navigation.navigate(
      "ImpactDetails",
      {
        impact: impact,
        impactId: impact.id,
        postId: impact.id,
      }
    );

  };


  // ==========================================
  // COMMUNITY STORY CARD
  // ==========================================

  const renderStory = ({ item }) => {

    return (

      <TouchableOpacity
        style={styles.card}
        onPress={() => openImpact(item)}
        activeOpacity={0.85}
      >

        {/* USER INFORMATION */}

        <View style={styles.userRow}>

          <Image
            source={
              item.userPhoto
                ? { uri: item.userPhoto }
                : require("../assets/icon.png")
            }
            style={styles.avatar}
          />

          <View style={styles.userInfo}>

            <Text
              style={styles.userName}
              numberOfLines={1}
            >
              {item.userName || "Moments Member"}
            </Text>

            <Text style={styles.time}>
              {formatDate(item.createdAt)}
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={21}
            color="#9A9186"
          />

        </View>


        {/* CATEGORY */}

        {item.category ? (

          <View style={styles.categoryBadge}>

            <Text style={styles.categoryText}>
              {item.category}
            </Text>

          </View>

        ) : null}


        {/* ACTION */}

        <Text style={styles.action}>
          {item.action || "A positive action"}
        </Text>


        {/* STORY */}

        {item.story ? (

          <Text
            style={styles.story}
            numberOfLines={4}
          >
            {item.story}
          </Text>

        ) : null}


        {/* IMPACT IMAGE */}

        {typeof item.imageUrl === "string" &&
        item.imageUrl.trim().length > 0 ? (

          <Image
            source={{
              uri: item.imageUrl.trim(),
            }}
            style={styles.impactImage}
            resizeMode="cover"
          />

        ) : null}


        {/* LOCATION AND PEOPLE HELPED */}

        <View style={styles.detailsRow}>

          {item.location ? (

            <View style={styles.detailItem}>

              <Ionicons
                name="location-outline"
                size={16}
                color="#8A6330"
              />

              <Text
                style={styles.detailText}
                numberOfLines={1}
              >
                {item.location}
              </Text>

            </View>

          ) : null}


          {item.peopleHelped != null &&
          Number(item.peopleHelped) > 0 ? (

            <View style={styles.detailItem}>

              <Ionicons
                name="people-outline"
                size={16}
                color="#53745C"
              />

              <Text style={styles.detailText}>
                {item.peopleHelped} helped
              </Text>

            </View>

          ) : null}

        </View>


        {/* FOOTER */}

        <View style={styles.footer}>

          <View style={styles.footerMessage}>

            <Ionicons
              name="heart"
              size={17}
              color="#B89555"
            />

            <Text style={styles.footerText}>
              Inspiring positive change
            </Text>

          </View>

          <Text style={styles.readMore}>
            View Story
          </Text>

        </View>

      </TouchableOpacity>

    );

  };


  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {

    return (

      <SafeAreaView style={styles.container}>

        <View style={styles.centered}>

          <ActivityIndicator
            size="large"
            color="#244C3A"
          />

          <Text style={styles.loadingText}>
            Loading Community Stories...
          </Text>

        </View>

      </SafeAreaView>

    );

  }


  // ==========================================
  // SCREEN
  // ==========================================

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
          activeOpacity={0.7}
        >

          <Ionicons
            name="arrow-back"
            size={23}
            color="#244C3A"
          />

        </TouchableOpacity>


        <View style={styles.headerTextContainer}>

          <Text style={styles.headerTitle}>
            Community Stories
          </Text>

          <Text style={styles.headerSubtitle}>
            Good actions. Real people. Meaningful change.
          </Text>

        </View>

      </View>


      {/* INTRODUCTION */}

      <View style={styles.introCard}>

        <View style={styles.introIcon}>

          <Ionicons
            name="leaf-outline"
            size={25}
            color="#244C3A"
          />

        </View>

        <View style={styles.introContent}>

          <Text style={styles.introTitle}>
            Be inspired by kindness
          </Text>

          <Text style={styles.introSubtitle}>
            Discover the positive actions people
            are taking in their communities.
          </Text>

        </View>

      </View>


      {/* STORIES FEED */}

      <FlatList
        data={stories}
        keyExtractor={(item) => item.id}
        renderItem={renderStory}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          stories.length === 0
            ? styles.emptyContainer
            : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#244C3A"
          />
        }
        ListEmptyComponent={

          <View style={styles.empty}>

            <Ionicons
              name="leaf-outline"
              size={45}
              color="#B89555"
            />

            <Text style={styles.emptyTitle}>
              No Community Stories Yet
            </Text>

            <Text style={styles.emptyText}>
              When people share their positive
              actions, their stories will appear here.
            </Text>

          </View>

        }
      />

    </SafeAreaView>

  );

}


// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F8F6F0",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 15,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EAE4D9",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F1F3ED",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#244C3A",
  },

  headerSubtitle: {
    fontSize: 11,
    lineHeight: 16,
    color: "#81776F",
    marginTop: 4,
  },

  introCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 15,
    marginTop: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#EAF0E7",
    borderWidth: 1,
    borderColor: "#D8E3D4",
  },

  introIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  introContent: {
    flex: 1,
  },

  introTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#244C3A",
  },

  introSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: "#637366",
    marginTop: 5,
  },

  listContent: {
    paddingTop: 10,
    paddingBottom: 120,
  },

  card: {
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 16,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E2D7",
    elevation: 1,
  },

  userRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 47,
    height: 47,
    borderRadius: 24,
    backgroundColor: "#F0ECE8",
    borderWidth: 1,
    borderColor: "#E7E0D6",
  },

  userInfo: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },

  userName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2C241F",
  },

  time: {
    fontSize: 11,
    color: "#91867D",
    marginTop: 4,
  },

  categoryBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#EDF3EA",
    borderColor: "#DCE7D7",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 14,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#3E6849",
  },

  action: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: "800",
    color: "#2C241F",
    marginTop: 13,
  },

  story: {
    fontSize: 13,
    lineHeight: 21,
    color: "#756B63",
    marginTop: 7,
  },

  impactImage: {
    width: "100%",
    height: 220,
    borderRadius: 15,
    marginTop: 13,
    backgroundColor: "#F0ECE8",
  },

  detailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 13,
  },

  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    marginBottom: 4,
  },

  detailText: {
    fontSize: 11,
    color: "#756B63",
    marginLeft: 5,
    maxWidth: 190,
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F0EAE2",
    marginTop: 14,
    paddingTop: 12,
  },

  footerMessage: {
    flexDirection: "row",
    alignItems: "center",
  },

  footerText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#81776F",
    marginLeft: 6,
  },

  readMore: {
    fontSize: 12,
    fontWeight: "800",
    color: "#244C3A",
  },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    fontSize: 13,
    color: "#81776F",
    marginTop: 12,
  },

  emptyContainer: {
    flexGrow: 1,
  },

  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 35,
    paddingVertical: 65,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#244C3A",
    marginTop: 16,
    textAlign: "center",
  },

  emptyText: {
    fontSize: 13,
    lineHeight: 21,
    color: "#81776F",
    textAlign: "center",
    marginTop: 8,
  },

});