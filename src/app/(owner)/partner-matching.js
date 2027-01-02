import Native from "../../screens/owner/PartnerMatchingScreen";
import { Platform } from "react-native";
import { Roadside } from "@/components/Dispatch";
export default Platform.OS==="web" ? Roadside : Native;
