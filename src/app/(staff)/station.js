import Native from "../../screens/station/StationOperatorScreen";
import { Platform } from "react-native";
import { StationList } from "@/components/Dispatch";
export default Platform.OS==="web" ? StationList : Native;
