import Native from "../../screens/partner/GarageRegistrationScreen";
import { Platform } from "react-native";
import { GarageProfile } from "@/components/Dispatch";
export default Platform.OS==="web" ? GarageProfile : Native;
