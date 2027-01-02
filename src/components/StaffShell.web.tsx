import type { ReactNode } from "react";
import type { ServerProfile } from "@/lib/api";
import {getRoleMeta} from "@/lib/roles";
import {Shell} from "./web/Shell";
import {NAV_BY_ROLE} from "./staffLinks";
export {NAV_BY_ROLE};

export default function StaffShell({profile,children}:{profile:ServerProfile;children:ReactNode}){
  return <Shell links={NAV_BY_ROLE[getRoleMeta(profile.role)?.key??"ev_owner"]}>
    <div className="ev-staff-page">{children}</div>
  </Shell>;
}
