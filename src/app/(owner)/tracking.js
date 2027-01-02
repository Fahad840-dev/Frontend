import Native from "../../screens/owner/LiveStatusScreen";
import { Platform } from "react-native";
import { Tracking } from "@/components/Dispatch";
export default Platform.OS==="web" ? Tracking : Native;
