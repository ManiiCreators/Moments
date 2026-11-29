import React from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const COLORS = {
  background: "#F8F6F0",
  white: "#FFFFFF",
  green: "#244C3A",
  greenLight: "#E8F0E8",
  gold: "#B89555",
  text: "#24332B",
  secondary: "#777D75",
  border: "#E8E5DB",
};

const communitySections = [
  {
    id: "around",
    icon: "location-outline",
    title: "Around You",
    description:
      "Discover people, activities, and opportunities in your local community.",
    button: "Explore Community",
    route: "AroundYou",
    color: "#E8F0E8",
  },
  {
    id: "support",
    icon: "heart-outline",
    title: "Help & Support",
    description:
      "Find opportunities to help people and offer support when it matters.",
    button: "Discover Ways to Help",
    color: "#F6EAE5",
  },
  {
    id: "activities",
    icon: "leaf-outline",
    title: "Local Activities",
    description:
      "Discover volunteering opportunities, local events, and meaningful activities.",
    button: "Explore Activities",
    color: "#F1EEDD",
  },
  {
    id: "stories",
    icon: "people-outline",
    title: "Community Stories",
    description:
      "Get inspired by people who are making a positive difference every day.",
    button: "Discover Stories",
    color: "#F3E8F0",
  },
];

export default function CommunityHome({ navigation }) {
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Premium Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.eyebrow}>TOGETHER WE CAN</Text>
              <Text style={styles.title}>Community</Text>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="people"
                size={27}
                color={COLORS.green}
              />
            </View>
          </View>

          <Text style={styles.subtitle}>
            Small acts of kindness can create a big difference.
            Find your people, share your kindness, and grow together.
          </Text>
        </View>

        {/* Community Hero */}
        <View style={styles.hero}>
          <View style={styles.heroDecoration}>
            <Ionicons
              name="heart"
              size={24}
              color="#DCC79C"
            />
          </View>

          <Text style={styles.heroEyebrow}>YOUR COMMUNITY, YOUR IMPACT</Text>

          <Text style={styles.heroTitle}>
            Together, we make{"\n"}a difference.
          </Text>

          <Text style={styles.heroDescription}>
            Every helping hand matters. Discover meaningful ways
            to connect, care, and create positive change.
          </Text>

          <View style={styles.heroFooter}>
            <View style={styles.heroIconCircle}>
              <Ionicons
                name="heart-outline"
                size={20}
                color={COLORS.green}
              />
            </View>

            <Text style={styles.heroFooterText}>
              Connect • Care • Contribute
            </Text>
          </View>
        </View>

        {/* Explore Community */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Explore Community</Text>
            <Text style={styles.sectionSubtitle}>
              Find your way to make a difference
            </Text>
          </View>

          <Ionicons
            name="compass-outline"
            size={25}
            color={COLORS.gold}
          />
        </View>

        {/* Community Cards */}
        {communitySections.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View
                style={[
                  styles.cardIconContainer,
                  { backgroundColor: item.color },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={27}
                  color={COLORS.green}
                />
              </View>

              <Ionicons
              name="chevron-forward"
              size={21}
              color={COLORS.gold}
              />
            </View>

            <Text style={styles.cardTitle}>{item.title}</Text>

            <Text style={styles.cardText}>{item.description}</Text>

            <TouchableOpacity
              style={styles.outlineButton}
              activeOpacity={0.75}
              onPress={() => {
  if (item.route) {
    navigation.navigate(item.route);
  } else if (item.id === "stories") {
    navigation.navigate("CommunityStories");
  } else {
    Alert.alert(
      item.title,
      "This feature is coming soon!"
    );
  }
}}
            >
              <Text style={styles.outlineButtonText}>
                {item.button}
              </Text>

              <Ionicons
                name="arrow-forward"
                size={17}
                color={COLORS.green}
              />
            </TouchableOpacity>
          </View>
        ))}

        {/* Joined Initiatives */}
        <View style={styles.initiativeCard}>
          <View style={styles.initiativeTop}>
            <View style={styles.initiativeIcon}>
              <Ionicons
                name="hand-left-outline"
                size={29}
                color={COLORS.white}
              />
            </View>

            <View style={styles.initiativeBadge}>
              <Text style={styles.initiativeBadgeText}>
                YOUR JOURNEY
              </Text>
            </View>
          </View>

          <Text style={styles.initiativeTitle}>
            Joined Initiatives
          </Text>

          <Text style={styles.initiativeDescription}>
            Keep track of the initiatives you participate in
            and follow your journey towards creating meaningful change.
          </Text>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("JoinedInitiatives")}
          >
            <Text style={styles.primaryButtonText}>
              View My Initiatives
            </Text>

            <Ionicons
              name="arrow-forward"
              size={19}
              color={COLORS.white}
            />
          </TouchableOpacity>
        </View>

        {/* Closing Message */}
        <View style={styles.closingMessage}>
          <Ionicons
            name="heart"
            size={19}
            color={COLORS.gold}
          />

          <Text style={styles.closingText}>
            A better world begins with us.
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
  paddingHorizontal: 20,
  paddingTop: 15,
  paddingBottom: 120,
},

  header: {
    marginBottom: 23,
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2.2,
    color: COLORS.gold,
    marginBottom: 7,
  },

  title: {
    fontSize: 33,
    fontWeight: "800",
    color: COLORS.green,
    letterSpacing: -0.7,
  },

  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: COLORS.greenLight,
    justifyContent: "center",
    alignItems: "center",
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.secondary,
    marginTop: 11,
    maxWidth: 340,
  },

  hero: {
    backgroundColor: COLORS.green,
    borderRadius: 25,
    padding: 23,
    marginBottom: 30,
    overflow: "hidden",
  },

  heroDecoration: {
    position: "absolute",
    right: -12,
    top: -10,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.07)",
    justifyContent: "center",
    alignItems: "center",
  },

  heroEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#DCC79C",
    marginBottom: 13,
  },

  heroTitle: {
    fontSize: 29,
    lineHeight: 36,
    fontWeight: "800",
    color: COLORS.white,
    marginBottom: 11,
  },

  heroDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: "#E1E9E2",
    marginBottom: 20,
  },

  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.17)",
    paddingTop: 16,
  },

  heroIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "#F3EBDD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  heroFooterText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.white,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.text,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 5,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 21,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },

  cardIconContainer: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 8,
  },

  cardText: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.secondary,
    marginBottom: 19,
  },

  outlineButton: {
    minHeight: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#D8E1D8",
    backgroundColor: "#FAFBF8",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  outlineButtonText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.green,
  },

  initiativeCard: {
    backgroundColor: "#F0EBDD",
    borderRadius: 23,
    padding: 21,
    marginTop: 5,
    borderWidth: 1,
    borderColor: "#E1D7C2",
  },

  initiativeTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  initiativeIcon: {
    width: 56,
    height: 56,
    borderRadius: 19,
    backgroundColor: COLORS.green,
    justifyContent: "center",
    alignItems: "center",
  },

  initiativeBadge: {
    backgroundColor: "#E3D7BD",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
  },

  initiativeBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.green,
  },

  initiativeTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.green,
    marginBottom: 9,
  },

  initiativeDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: "#697168",
  },

  divider: {
    height: 1,
    backgroundColor: "#DDD3BD",
    marginVertical: 19,
  },

  primaryButton: {
    minHeight: 51,
    borderRadius: 15,
    backgroundColor: COLORS.green,
    paddingHorizontal: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.white,
  },

  closingMessage: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 26,
    marginBottom: 5,
  },

  closingText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.secondary,
    marginLeft: 8,
  },
});