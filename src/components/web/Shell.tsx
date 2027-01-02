import {useState,useEffect,type ReactNode} from "react";
import {useRouter,usePathname,type Href} from "expo-router";
import {apiRequest,formatRole} from "@/lib/api";
import {signOut} from "@/lib/auth";
import {clearSessionProfile,useSessionProfile} from "@/lib/session";
import {Brand,Icon,type SymbolName} from "./Art";
import {Dialog,Empty} from "./Controls";
import {AccountRoles} from "./AccountRoles";

import {useFocusEffect} from "expo-router";
import {useCallback} from "react";
import {visibleRefresh} from "@/lib/visibleRefresh";

type EventData={target_role?:string;page?:string;issue_id?:number;request_id?:number;job_id?:number};
function noticeLink(role:string|undefined,data?:EventData){
  if(!role||!data||role!==data.target_role)return null;
  const id=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0;
  if(role==="ev_owner"&&id(data.issue_id))return "/request-mechanic?request="+data.issue_id;
  if(role==="ev_owner"&&id(data.request_id))return "/partner-matching?request="+data.request_id;
  if(role==="roadside_partner"&&id(data.request_id))return "/roadside?job="+data.request_id;
  if(id(data.job_id)&&["mechanic","partner","roadside_partner"].includes(role)){
    const path=data.page==="jobs"?"/jobs":role==="mechanic"?"/mechanic-requests":role==="partner"?"/partner-dashboard":"/roadside";
    return path+"?job="+data.job_id;
  }
  return null;
}
type Notice={data?:EventData;id:number;title:string;body:string;created_at:string;read_at:string|null};
function Notifications(){
  const router=useRouter();
  const {profile}=useSessionProfile();
  const [count,setCount]=useState(0);
  const [open,setOpen]=useState(false);
  const [rows,setRows]=useState<Notice[]>([]);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [unreadOnly,filter]=useState(false);
  const [saving,lock]=useState(false);
  const visible=unreadOnly?rows.filter(n=>!n.read_at):rows;
  useFocusEffect(useCallback(()=>{
    let active=true;
    const load=async()=>{
      try{
        const [unread,feed]=await Promise.all([apiRequest<{count:number}>("/notifications/unread"),open?apiRequest<Notice[]>("/notifications"):null]);
        if(!active)return;
        setCount(unread.count);
        if(feed)setRows(feed);
        setError("");
      }catch{if(active)setError("Could not load notifications.")}
    };
    const stop=visibleRefresh(load,15000);
    return ()=>{active=false;stop()};
  },[open,refresh]));
  async function mark(id?:number){
    lock(true);
    try{
      await apiRequest(id?"/notifications/read":"/notifications/read-all",{method:"POST",body:JSON.stringify({notification_id:id})});
      setRefresh(r=>r+1);
    }catch{setError("Could not update notifications. Please retry.")}
    finally{lock(false)}
  }
  return <>
    <button className="ev-icon ev-bell" aria-label={"Notifications, "+count+" unread"} title="Notifications" onClick={()=>setOpen(true)}>
      <Icon name="bell"/>{count>0&&<b>{count>99?"99+":count}</b>}
    </button>
    {open&&<Dialog title="Notifications" close={()=>setOpen(false)}>
      <div className="ev-between">
        <div className="ev-tabs"><button aria-pressed={!unreadOnly} onClick={()=>filter(false)}>Recent</button>
          <button aria-pressed={unreadOnly} onClick={()=>filter(true)}>Unread ({count})</button></div>
        {!!count&&<button className="ev-link" disabled={saving} onClick={()=>mark()}>Mark all read</button>}
      </div>
      {error?<p role="alert" className="ev-error">{error}</p>:!visible.length&&<Empty icon="bell" title={unreadOnly?"All caught up":"No notifications yet"} detail="New messages will appear here."/>}
      {visible.map(n=><div className="ev-note" key={n.id}><h3>{n.title}</h3><p>{n.body}</p><div className="ev-between">
        <small>{new Date(n.created_at).toLocaleString()}</small>{n.data?.target_role&&profile?.role!==n.data.target_role&&<small>Switch to {formatRole(n.data.target_role)} to view this update.</small>}{noticeLink(profile?.role,n.data)&&<button className="ev-link" onClick={()=>{if(!n.read_at)void mark(n.id);setOpen(false);router.navigate(noticeLink(profile?.role,n.data) as Href)}}>Open request</button>}{!n.read_at&&<button className="ev-link" disabled={saving} onClick={()=>mark(n.id)}>Mark read</button>}</div></div>)}
    </Dialog>}
  </>;
}

type Link={label:string;href:string};
const icons:Record<string,SymbolName>={"/workspace":"home","/jobs":"wrench","/history":"clock","/statements":"list","/invoices":"list","/maintenance":"calendar","/rules":"calendar","/accounts":"user","/station-map":"pin","/":"home","/garage":"car","/request-mechanic":"wrench","/partner-matching":"road","/stations":"charge","/mechanic-requests":"list","/applications":"user","/partner-dashboard":"list","/station":"charge","/roadside":"road","/partner-garage":"car","/pricing":"speed"};
const ownerLinks=[
  {href:"/", label:"Overview"}, {href:"/garage",label:"My garage"},
  {href:"/request-mechanic",label:"Service bookings"}, {href:"/partner-matching",label:"Roadside help"},
  {href:"/stations",label:"Charging stations"},{href:"/maintenance",label:"Maintenance"},{href:"/invoices",label:"Invoices"}
];

export function Shell({children,links=ownerLinks,section="",select,urdu=false,toggleLanguage}:{
  children:ReactNode;links?:Link[];section?:string;select?:(href:string)=>void;urdu?:boolean;toggleLanguage?:()=>void;
}){
  const {profile}=useSessionProfile();
  const router=useRouter();
  const pathname=usePathname();
  const [menu,setMenu]=useState(false);
  const [account,setAccount]=useState(false);
  const name=profile?.full_name||profile?.email||"Account";
  const role=profile?formatRole(profile.role):"";
  const active=section||(pathname==="/tracking"?"/request-mechanic":pathname);
  const navigate=(href:string)=>{
    setMenu(false);
    if(select) select(href);
    else router.navigate(href as Href);
  };
  async function leave(){
    if(profile && ["mechanic","partner","roadside_partner"].includes(profile.role)){
      try {
        await apiRequest("/estimates/provider/offline",{method:"POST"});
      } catch {
        if(!window.confirm("Could not take you offline. You may still receive requests. Sign out anyway?"))return;
      }
    }
    try{await signOut()}finally{clearSessionProfile();router.replace("/")}
  }
  const nav=<>
    <div className="ev-nav-label">{urdu?"میری گاڑی":profile?.role==="ev_owner"?"Menu":role}</div>
    <nav>{links.map(({label,href},i)=><button key={href} aria-current={href===active?"page":undefined} onClick={()=>navigate(href)}>
      <Icon name={icons[href]||"list"}/>{urdu?["جائزہ","میرا گیراج","سروس بکنگ","ہنگامی مدد","چارجنگ اسٹیشن","دیکھ بھال","رسیدیں"][i]:label}
    </button>)}</nav>
    <div className="ev-nav-bottom">
      {toggleLanguage&&<button onClick={toggleLanguage}><Icon name="globe"/>{urdu?"English":"اردو"}</button>}
      <button onClick={leave}><Icon name="logout"/>Sign out</button>
    </div>
  </>;
  return <div className="ev ev-shell">
    <aside><Brand/>{nav}</aside>
    <div className="ev-body">
      <header>
        <button className="ev-mobile-menu ev-icon" aria-label="Menu" onClick={()=>setMenu(true)}><Icon name="menu"/></button>
        <div className="ev-small-logo"><Brand/></div>
        <div className="ev-date"><Icon name="calendar" size={17}/>{new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
        <Notifications/>
        <button className="ev-profile" onClick={()=>setAccount(true)} aria-label="Account and roles" title="Manage or switch roles">
          <b>{name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()}</b>
          <span>{name}<small>{role}</small></span><Icon name="next" size={15}/>
        </button>
      </header>
      <main key={active}>{children}</main>
    </div>
    {menu&&<Dialog title="EV Care" close={()=>setMenu(false)}>{nav}</Dialog>}
    {account&&<Dialog title="Your account" close={()=>setAccount(false)}>
      <div><h3>{name}</h3><p>{profile?.email}</p><p>{profile?.phone}</p><small>{role}</small></div>
      {profile&&<AccountRoles profile={profile} onSwitch={()=>setAccount(false)}/>}
      <button className="ev-btn outline" onClick={leave}><Icon name="logout"/>Sign out</button>
    </Dialog>}
  </div>;
}
