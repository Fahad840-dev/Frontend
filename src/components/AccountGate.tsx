import type {ServerProfile,UserRole} from "@/lib/api";

export interface AccountGateProps {
  profile: ServerProfile|null;
  error:string;
  retry:(role?:UserRole)=>void;
  onSignOut:()=>void;
}

// Native account states are rendered by IndexScreen.
export default function AccountGate(_props:AccountGateProps){return null}
