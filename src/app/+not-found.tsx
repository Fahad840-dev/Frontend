import { Link } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "@/lib/theme";

export default function MissingPage() {
  return <View style={styles.page}>
    <Text accessibilityRole="header" style={styles.title}>Page not found</Text>
    <Text>This address does not match an EV Care page.</Text>
    <Link href="/" replace style={styles.link}>Return to my dashboard</Link>
  </View>;
}
const styles=StyleSheet.create({
  page:{flex:1,alignItems:"center",justifyContent:"center",gap:16,backgroundColor:colors.appBg},
  title:{fontSize:26,fontWeight:"700",color:colors.text},
  link:{color:colors.primary,fontWeight:"600"}
});
