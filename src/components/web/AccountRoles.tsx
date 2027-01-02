import {useEffect,useState} from "react";
import {apiRequest,type ServerProfile} from "@/lib/api";
import {ROLE_META,SELF_SIGNUP_STAFF_ROLES,type RoleKey} from "@/lib/roles";
import {useRouter, type Href} from "expo-router";
import {getRoleHome} from "@/lib/roles";
import {fetchSessionProfile,setSessionProfile} from "@/lib/session";
import VerificationCode from "../VerificationCode";
import {Icon} from "./Art";
import {ProviderApplication} from "./ProviderApplication";

type Membership={role:RoleKey;status:"approved"|"pending"|"declined"|"needs_info"|"suspended"};
type Summary={active:string;roles:Membership[];applications?:{role:string;submitted:boolean;review_note?:string}[]};
const choices:RoleKey[]=["ev_owner",...SELF_SIGNUP_STAFF_ROLES];

export function AccountRoles({profile,onSwitch}:{profile:ServerProfile;onSwitch?:()=>void}){
  const router=useRouter();
  const [data,setData]=useState<Summary|null>(null);
  const [adding,expand]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  const [notice,say]=useState("");
  const [checking,check]=useState(true);
  const [refresh,reload]=useState(0);
  const gated=profile.role==="pending";
  const [editing,edit]=useState<RoleKey|null>(null);
  useEffect(()=>{
    let current=true;
    fail("");check(true);
    apiRequest<Summary>("/auth/roles",{cache:"no-store"}).then(async result=>{
      if(!current)return;
      setData(result);
      if(result.active!==profile.role){
        await fetchSessionProfile(true);
        return;
      }
      if(!refresh)return;
      const checked="Checked at "+new Date().toLocaleTimeString()+". ";
      if(!gated){say(checked+"Account roles are up to date.");return}
      const role=profile.requested_staff_role;
      const member=result.roles.find(m=>m.role===role);
      const info=result.applications?.find(a=>a.role===role);
      const messages={
        pending:info?.submitted?"Your application is still awaiting admin approval.":"Complete your application to send it for review.",
        needs_info:"The admin requested more information. Review the feedback below.",
        declined:"Your application was declined. Review the feedback before resubmitting.",
        approved:"Approved. Switch to your provider role below.",
        suspended:"Access suspended. Contact the administrator."
      };
      say(checked+(member?messages[member.status]:"Review your available roles below."));
    }).catch(()=>{if(current){say("");fail("Could not check your account status. Please try again.")}})
      .finally(()=>{if(current)check(false)});
    return ()=>{current=false};
  },[refresh,gated,profile.role,profile.requested_staff_role]);
  function refreshRoles(){
    say("");check(true);reload(n=>n+1);
  }
  const available=choices.filter(key=>!data?.roles.some(m=>m.role===key));
  async function change(role:RoleKey,add:boolean){
    if(busy)return;
    setBusy(true);fail("");say("");
    const options={method:"POST",body:JSON.stringify({role})};
    try{
      if(add){
        const result=await apiRequest<Summary>("/auth/roles",options);
        setData(result);expand(false);
        if(!result.roles.some(m=>m.role===role&&m.status==="approved")){
          edit(role);
          return;
        }
      }
      const result=await apiRequest<Summary>("/auth/roles/switch",options);
      onSwitch?.();
      setSessionProfile({...profile,role:result.active as ServerProfile["role"]});
      try { localStorage.setItem("ev-role-change",String(Date.now())); } catch {}
      router.replace(getRoleHome(result.active) as Href);
    }catch(e){
      fail(e instanceof Error?e.message:"Could not update your roles.");
    }finally{setBusy(false)}
  }
  return <section className="ev-roles">
    {gated&&<button type="button" className="ev-btn primary" disabled={busy||checking} onClick={refreshRoles}>
      {checking?"Checking status...":"Check status"}
    </button>}
    <div role="status" aria-live="polite">{notice&&<p>{notice}</p>}</div>
    <div className="ev-between"><h3>Account roles</h3>
      {!gated&&<button className="ev-link" disabled={busy||checking} onClick={refreshRoles}><Icon name="refresh" size={15}/>{checking?"Refreshing...":"Refresh"}</button>}
    </div>
    {!data&&!error&&<small>Loading roles…</small>}
    {editing&&<ProviderApplication role={editing} profile={profile} close={sent=>{
      edit(null);if(sent){refreshRoles()}
    }}/>}
    {data?.roles.map(({role,status})=>{
      const info=data.applications?.find(a=>a.role===role);
      const draft=status==="pending"&&!info?.submitted;
      return <div key={role}><div className="ev-role-line">
      <span>{ROLE_META[role].label}</span>
      {role===data.active&&role===profile.role?<span className="ev-status">Active</span>:
        status==="approved"?<button className="ev-link" disabled={busy} onClick={()=>change(role,false)}>Switch <Icon name="next" size={15}/></button>:
        <small>{draft?"Incomplete":status==="pending"?"Awaiting approval":status==="needs_info"?"More information needed":status==="suspended"?"Suspended":"Rejected"}</small>}
      </div>
      {status!=="approved"&&info?.review_note&&<p>{info.review_note}</p>}
      {(draft||status==="declined"||status==="needs_info")&&<button className="ev-link" disabled={!profile.is_verified||busy} onClick={()=>edit(role)}>{draft?"Complete application":"Edit and resubmit"}</button>}
    </div>})}
    {error&&<div role="alert" className="ev-error">{error}</div>}
    {data&&available.length>0&&<>
      <button className="ev-btn outline" disabled={busy} aria-expanded={adding} onClick={()=>expand(!adding)}>
        <Icon name={adding?"close":"plus"} size={16}/>{adding?"Close role list":"Add role"}
      </button>
      {adding&&<>
        <small>Each provider role requires a separate application and administrator approval.</small>
        {available.map(key=><div className="ev-role-line" key={key}>
          <span>{ROLE_META[key].label}</span>
          <button className="ev-link" disabled={busy||(key!=="ev_owner"&&!profile.is_verified)}
            onClick={()=>change(key,true)}>{key==="ev_owner"?"Add & switch":"Apply"}</button>
        </div>)}
        {!profile.is_verified&&profile.email&&profile.role!=="pending"&&<VerificationCode email={profile.email} onVerified={()=>window.location.reload()}/>}
      </>}
    </>}
    <small>Switching changes the active role on all devices. Only the active provider role receives new matches.</small>
  </section>;
}
