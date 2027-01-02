import Native from "../../screens/owner/RequestMechanicScreen";
import { Platform } from "react-native";
import { Owner } from "@/components/Dispatch";
export default Platform.OS==="web" ? Owner : Native;
