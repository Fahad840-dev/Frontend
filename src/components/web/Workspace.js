import {StationClaims} from "./StationClaims";
import {Suggestions} from "./FormFields";
import React,{useState} from "react";
import {useRouter} from "expo-router";
import {apiRequest,formatRole} from "@/lib/api";
import {useSessionProfile} from "@/lib/session";
import {Availability,Page,useData} from "../Dispatch";
import {Dialog,Empty,Status} from "./Controls";
import {Shell} from "./Shell";
import {Icon} from "./Art";
import {GeoMap,validPoint,directions} from "./Geo";
import {OfferClock} from "./OfferClock";

const money=n=>"PKR "+Number(n).toLocaleString("en-PK");
const date=s=>new Date(s).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const save=(url,body,method="POST")=>apiRequest(url,{method,body:JSON.stringify(body)});
const titles={mechanic:"Mechanic overview",partner:"Workshop overview",roadside_partner:"Roadside overview",
  station_operator:"Charging network",admin:"Platform overview"};
const queue={mechanic:"/mechanic-requests",partner:"/partner-dashboard",roadside_partner:"/roadside"};

function Metrics({items}){
  const router=useRouter();
  return <div className="ev-stats">{items.map(([icon,title,value,path])=>
    <button key={title} onClick={()=>router.push(path)} className="ev-panel">
      <span className="ev-between"><span className="ev-tile"><Icon name={icon}/></span><Icon name="next" size={16}/></span>
      <strong>{value}</strong><span>{title}</span>
    </button>)}</div>;
}

function Priority({title,detail,path,action,icon}){
  const router=useRouter();
  return <div className="ev-priority ev-between">
    <div className="ev-inline"><span className="ev-tile"><Icon name={icon} size={25}/></span>
      <div><h2>{title}</h2><p>{detail}</p></div></div>
    <button className="ev-btn primary" onClick={()=>router.push(path)}>{action}<Icon name="arrow" size={16}/></button>
  </div>;
}

export function Workspace(){
  const {profile}=useSessionProfile();
  if(profile?.role==="admin")return <AdminHome/>;
  if(profile?.role==="station_operator")return <StationHome/>;
  if(queue[profile?.role])return <ProviderHome role={profile.role}/>;
  return <div className="ev-container ev-stack" role="status">
    <h1>Workspace unavailable</h1>
    <p>Check your active role or reload your account.</p>
    <a className="ev-btn primary" href="/">Return to account</a>
  </div>;
}

function ProviderHome({role}){
  const router=useRouter();
  const road=role==="roadside_partner";
  const shop=role==="partner";
  const state=useData([road?"/roadside/requests":"/partner-matching/dashboard","/estimates/provider/profile","/estimates/pricing/me","/estimates"],role,true,!road);
  const [data,profile,pricing,charges]=state.data;
  const base=profile??{};
  const rates=Array.isArray(pricing)?pricing:[];
  const estimates=Array.isArray(charges)?charges:[];
  const requests=road?data:data?.requests;
  const rows=Array.isArray(requests)?requests:[];
  const garage=data?.garage;
  const incoming=rows.filter(j=>["pending","active"].includes(j.status));
  const working=rows.filter(j=>["dispatched","accepted","in_progress"].includes(j.status));
  const completed=rows.filter(j=>["completed","resolved"].includes(j.status));
  const offers=rows.filter(j=>j.status==="offered");
  const prices=rates.filter(r=>road?r.category==="roadside":r.category!=="roadside"&&(!shop||garage?.services?.includes(r.category)));
  const needsGarage=shop&&(!garage||!garage.is_available);
  const setup=needsGarage||!base.is_available||!prices.length;
  const current=[...working,...incoming,...offers].slice(0,6);
  const next=working.length?"/jobs":queue[role];
  const estimate=j=>estimates.find(e=>e.job_id===j.id&&e.job_type===(road?"roadside":role));
  const tasks=[
    ...(shop?[["Garage accepting bookings",garage?.is_available,"/partner-garage"]]:[]),
    ["Dispatch base online",base.is_available,"/pricing"],
    [road?"Roadside rate saved":"Service rates saved",prices.length>0,"/pricing"],
  ];
  return <Page title={titles[role]} summary={garage&&shop?garage.garage_name:road?"Coordinate pickups and journeys.":"Manage requests, estimates and work in progress."} state={state}>
    {(!!working.length||!setup)&&<Priority icon={road?"road":shop?"car":"wrench"}
      title={working.length?"Work in progress":incoming.length?"New requests nearby":"Ready for requests"}
      detail={working.length?"Review estimates and update your assigned jobs.":base.service_radius_km+" km coverage · "+prices.length+" active rate"+(prices.length===1?"":"s")}
      path={next}
      action={working.length?"View jobs":road?"Open dispatch":"View requests"}/>}
    <Availability {...{state,base,rates,role,garage}}/>
    <Metrics items={[
      [road?"road":"list",road?"Nearby calls":"New requests",incoming.length,queue[role]],
      ["wrench","Active jobs",working.length,"/jobs"],
      road?["gps","En route",working.filter(j=>j.journey==="en_route").length,"/jobs"]:["clock","Offers sent",offers.length,queue[role]],
      ["check","Completed",completed.length,"/history"]]}/>
    <div className="ev-workspace-grid">
      <section className="ev-panel ev-stack"><h2>{road?"Dispatch queue":"Work queue"}</h2>
        {!current.length&&<Empty icon="list" title="Queue clear" detail="New requests appear here automatically."/>}
        {current.map(j=><button className="ev-task" key={j.id} onClick={()=>router.push((working.includes(j)?"/jobs":queue[role])+"?job="+j.id)}>
          <span><strong>{j.title||j.emergency_type?.replaceAll("_"," ")}</strong>
            <small>#{j.id} · {working.includes(j)?(estimate(j)?"Estimate "+estimate(j).status:"Waiting for estimate"):j.location||(j.distance_km!=null?Number(j.distance_km).toFixed(1)+" km":"Service request")}</small>
            {!working.includes(j)&&j.expires_at&&<OfferClock expires={j.expires_at}/>}</span>
          <Status value={j.status==="offered"?"Offer sent":j.journey||j.status}/><Icon name="next" size={16}/></button>)}
      </section>
      <section className="ev-panel ev-stack"><h2>Availability</h2>
        {tasks.map(([name,ok,path])=><button className="ev-task" key={name} onClick={()=>router.push(path)}>
          <Icon name={ok?"check":"clock"}/><span>{name}<small>{ok?"Ready":"Needs attention"}</small></span><Icon name="next" size={16}/></button>)}
        {validPoint({latitude:base.base_latitude,longitude:base.base_longitude})&&
          <GeoMap label={base.service_radius_km+" km service radius"} radius={base.service_radius_km}
            pins={[{latitude:base.base_latitude,longitude:base.base_longitude,name:"Dispatch base",badge:"B"}]}/>}
      </section>
    </div>
  </Page>;
}

function StationReports(){
  const state=useData(["/stations/reports"]);
  const [rows=[]]=state.data;
  const [history,show]=useState(false);
  const open=rows.filter(r=>r.status==="open");
  return <section className="ev-panel ev-stack">
    <div className="ev-between"><h2>Station reports · {open.length} open</h2>
      <button className="ev-link" onClick={()=>show(!history)}>{history?"Open reports":"Review history"}</button>
    </div>
    {state.error&&<div role="alert" className="ev-error">{state.error}</div>}
    {state.notice&&<div role="status">{state.notice}</div>}
    {(history?rows.filter(r=>r.status!=="open"):open).map(r=><article className="ev-panel ev-stack" key={r.id}>
      <div className="ev-between"><h3>#{r.id} · {r.name}, {r.city}</h3><Status value={r.status}/></div>
      {r.events.map(e=><div key={e.id}><small>{e.action} · User #{e.actor_id} · {new Date(e.created_at).toLocaleString()}</small><p>{e.note}</p></div>)}
      {!history&&<form className="ev-fields" onSubmit={e=>{
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        const decision=e.nativeEvent.submitter?.value;
        if(!decision)return;
        state.run(()=>save("/stations/reports/"+r.id,{decision,note:form.get("note"),
          station_status:decision==="resolved"?form.get("status")||null:null},"PATCH"),"Report "+decision+".");
      }}>
        <label>Review note<textarea rows={3} placeholder="What did you verify or change?" required name="note" minLength={3} maxLength={400}/></label>
        {r.verified===false?<small>Public listing / Availability unknown</small>:<label>Station status on resolution<select name="status">
          <option value="">Keep current status ({r.station_status})</option>
          {["available","busy","maintenance","closed"].map(v=><option key={v}>{v}</option>)}
        </select></label>}
        <div className="ev-row"><button disabled={state.busy} className="ev-btn primary" value="resolved">Resolve</button>
          <button disabled={state.busy} className="ev-btn outline" value="rejected">Reject</button></div>
      </form>}
    </article>)}
  </section>;
}

function AdminControls(){
  const state=useData(["/admin/control"],undefined,true);
  const [data={}]=state.data;
  const [tab,select]=useState("Operations");
  const [closing,closeJob]=useState(null);
  const {team=[],pricing=[],audit=[],activity=[],areas=[]}=data;
  const [filter,setFilter]=useState("All");
  const [query,setQuery]=useState("");
  const urgent=j=>j.kind==="Roadside"&&j.status==="active";
  const waiting=j=>urgent(j)||["open","bidding"].includes(j.status);
  const attention=j=>waiting(j)&&(urgent(j)?Date.now()-Date.parse(j.created_at)>120000:
    Date.parse(j.search_until)<=Date.now()||!j.bids&&Date.parse(j.scheduled_at)<Date.now()+3600000);
  const filters={"All":()=>true,"Urgent":urgent,"Unassigned":waiting,"Scheduled":j=>!!j.scheduled_at,"Needs attention":attention};
  const results=activity.filter(j=>filters[filter](j)&&[j.id,j.kind,j.service_kind?.replaceAll("_"," "),j.title,j.status].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function download(){
    const keys=["kind","id","service_kind","status","created_at","scheduled_at","bids"];
    const csv=[keys.join(","),...results.map(j=>keys.map(k=>j[k]??"").join(","))].join("\r\n");
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    link.download="dispatch.csv";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function invite(email,revoke=false){
    if(!window.confirm((revoke?"Revoke administrator access for ":"Grant administrator access on verified sign-in to ")+email+"?"))return;
    state.run(()=>save("/admin/team",{email,revoke}),revoke?"Access revoked.":"Seat reserved. The user must sign in with this verified email.");
  }
  return <section className="ev-panel ev-stack">
    <div className="ev-between"><h2>Administration</h2>
      {state.updated&&!state.error&&<small>API and database responding · {state.updated.toLocaleTimeString()}</small>}
    </div>
    <div className="ev-row">{["Operations","Demand","Pricing","Team","Audit log"].map(v=>
      <button className={"ev-btn "+(tab===v?"primary":"outline")} key={v} onClick={()=>select(v)}>{v}</button>)}</div>
    {state.error&&<div className="ev-error" role="alert">{state.error}</div>}
    {state.notice&&<div className="ev-success" role="status">{state.notice}</div>}
    {tab==="Operations"&&<>
      <div className="ev-between"><h3>Dispatch monitor</h3><button className="ev-link" disabled={!results.length} onClick={download}>Export filtered CSV</button></div>
      <small>Up to 250 requests, urgent calls first. Flags roadside waits over 2 minutes, expired searches and appointments within an hour without offers.</small>
      <div className="ev-row">{Object.keys(filters).map(k=><button key={k} className={"ev-btn "+(filter===k?"primary":"outline")} onClick={()=>setFilter(k)}>{k} ({activity.filter(filters[k]).length})</button>)}</div>
      <label>Find a request<input type="search" value={query} placeholder="ID, service, title or status" onChange={e=>setQuery(e.target.value)}/></label>
      {!results.length&&<small>No matching requests.</small>}
      {closing&&<Dialog title={"Close "+closing.kind+" #"+closing.id} close={()=>closeJob(null)}>
        <form className="ev-fields" onSubmit={e=>{
          e.preventDefault();
          const reason=new FormData(e.currentTarget).get("reason").trim();
          if(reason.length<5)return;
          state.run(async()=>{await save("/admin/dispatch/"+closing.kind+"/"+closing.id+"/cancel",{reason});closeJob(null)},"Job closed. The owner can submit a new request.");
        }}>
          <p>This cancels the job and stops tracking. Confirm with the parties before closing active work.</p>
          <label>Reason shared with both parties<textarea name="reason" required minLength={5} maxLength={400}/></label>
          {state.error&&<p role="alert">{state.error}</p>}
          <button disabled={state.busy} className="ev-btn primary">Confirm cancellation</button>
        </form></Dialog>}
      {results.map(j=><div key={j.kind+j.id} className="ev-between ev-line"><span>{j.kind} #{j.id} / {j.service_kind?.replaceAll("_"," ")} / {j.title}
        <small>{j.scheduled_at?"Due ":"Created "}{new Date(j.scheduled_at||j.created_at).toLocaleString()} {waiting(j)&&" / "+(j.bids||0)+" live offers"}</small>
        {attention(j)&&<strong className="danger">Needs attention</strong>}</span><Status value={j.status}/>{["open","bidding","active","assigned","dispatched"].includes(j.status)&&<button className="ev-link danger" onClick={()=>closeJob(j)}>Close job</button>}</div>)}
    </>}
    {tab==="Demand"&&<>
      <h3>Service and roadside demand</h3>
      <small>Requests grouped into approximate 10 km areas. Darker red indicates more requests. Hover for counts.</small>
      {areas.length?<GeoMap large label="All-time request density" pins={areas.map(a=>({...a,name:"Requests",demand:a.jobs}))}/>:<p>No locations recorded.</p>}
      <h3>Service bookings by area</h3>
      {data.demand?.map(d=><div key={d.city} className="ev-between">{d.city}<strong>{d.jobs}</strong></div>)}
    </>}
    {tab==="Pricing"&&<>
      <h3>Minimum service offers</h3><small>Applies to new owner bookings in PKR. Providers set their own service and travel rates.</small>
      <div className="ev-grid">{pricing.map(r=><form key={r.category+r.minimum_pkr} className="ev-fields" onSubmit={e=>{
        e.preventDefault();const minimum_pkr=Number(new FormData(e.currentTarget).get("minimum"));
        state.run(()=>save("/admin/pricing/"+r.category,{minimum_pkr},"PUT"),"Minimum updated.");
      }}><label>{r.category} minimum (PKR)<input type="number" inputMode="numeric" step={1} name="minimum" required min={1000} max={5000000} defaultValue={r.minimum_pkr}/></label>
        <button disabled={state.busy} className="ev-btn outline">Save minimum</button></form>)}</div>
    </>}
    {tab==="Team"&&<>
      <h3>Administrators · {team.length}/4</h3>
      <small>Only the primary administrator can change membership. Each person signs in using their own verified address.</small>
      {team.map(member=><div key={member.email} className="ev-between ev-line">
        <span>{member.email}<small>{member.is_primary?"Primary admin":"Admin"} · {member.user_id?"Active":"Awaiting verified sign-in"}</small></span>
        {data.primary&&!member.is_primary&&<button className="ev-link danger" disabled={state.busy} onClick={()=>invite(member.email,true)}>Revoke access</button>}
      </div>)}
      {data.primary&&team.length<4&&<form className="ev-fields" onSubmit={e=>{e.preventDefault();invite(new FormData(e.currentTarget).get("email"))}}>
        <label>New administrator email<input name="email" type="email" placeholder="admin@example.com" autoCapitalize="none" maxLength={254} required/></label>
        <button className="ev-btn primary" disabled={state.busy}>Reserve admin seat</button></form>}
    </>}
    {tab==="Audit log"&&<>
      <h3>Latest 100 actions</h3>
      {audit.map(a=><div key={a.id} className="ev-line"><strong>{a.action} · {a.target}</strong>
        <small>{a.email} · {new Date(a.created_at).toLocaleString()}</small>{a.note&&<p>{a.note}</p>}</div>)}
    </>}
  </section>;
}

function AdminHome(){
  const state=useData(["/admin/overview"]);
  const [s={}]=state.data;
  return <Page title="Platform overview" summary="Account access and live service activity." state={state}>
    <Priority icon="user" title="Provider verification"
      detail="Review supporting documents before providers can receive work or publish stations."
      path="/applications" action="Review applications"/>
    <Metrics items={[["user","Active accounts",s.accounts,"/accounts"],["clock","Pending roles",s.pending,"/applications"],
      ["calendar","Published rules",s.rules,"/rules"]]}/>
    <AdminControls/>
    <StationClaims admin/>
    <StationReports/>
    <section className="ev-panel ev-stack"><h2>Current activity</h2>
      {[["Open service bookings",s.bookings],["Active roadside calls",s.roadside],["Available charging stations",s.available+" of "+s.stations]].map(([name,value])=>
        <div className="ev-between ev-line" key={name}>{name}<strong>{value}</strong></div>)}
    </section>
  </Page>;
}

export function Accounts(){
  const {profile}=useSessionProfile();
  const [change,edit]=useState(null);
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(1);
  const state=useData(["/admin/accounts?q="+encodeURIComponent(query)+"&page="+page]);
  const [data={rows:[]}]=state.data;
  return <Page title="Accounts" summary="Search registered users and check their granted roles." state={state}>
    <form className="ev-between" onSubmit={e=>{e.preventDefault();setQuery(e.currentTarget.elements.q.value.trim());setPage(1)}}>
      <input name="q" aria-label="Name or email" placeholder="Name or email" type="search" maxLength={100} style={{flex:"1 1 180px"}}/>
      <button className="ev-btn primary">Search</button>
    </form>
    <section className="ev-panel ev-stack">
      {!data.rows.length&&<p>No matching accounts.</p>}
      {data.rows.map(u=><div className="ev-between ev-line" key={u.id}>
        <div><strong>{u.full_name}</strong><small>{u.email} · {u.is_verified?"Verified":"Unverified"}</small>
          <small>{u.roles.map(formatRole).join(" · ")||"No roles yet"}</small></div>
        <Status value={u.is_active?formatRole(u.role):"disabled"}/>
        {!u.administrator&&u.id!==profile?.id&&<div className="ev-row">
          {u.is_active&&u.roles.filter(r=>r!=="admin"&&r!=="ev_owner").map(role=>
            <button key={role} className="ev-link danger" onClick={()=>edit({u,role,suspend:true})}>Suspend {formatRole(role)}</button>)}
          {u.is_active&&u.suspended?.map(role=><button key={role} className="ev-link" onClick={()=>edit({u,role,suspend:false})}>Restore {formatRole(role)}</button>)}
          <button className="ev-btn outline" onClick={()=>edit({u,role:"account",suspend:u.is_active})}>{u.is_active?"Suspend account":"Reactivate account"}</button>
        </div>}</div>)}
    </section>
    {change&&<Dialog title={(change.suspend?"Suspend ":"Restore ")+(change.role==="account"?"account":formatRole(change.role))} close={()=>edit(null)}>
      <form className="ev-fields" onSubmit={e=>{
        e.preventDefault();const reason=new FormData(e.currentTarget).get("reason");
        state.run(async()=>{
          await save("/admin/accounts/"+change.u.id+"/access",{role:change.role,suspend:change.suspend,reason},"PATCH");
          edit(null);
        },"Access updated.");
      }}>
        <p>{change.u.email} · {change.role==="account"?"This affects all roles.":"Other roles stay available."}</p>
        <label>Reason<textarea rows={3} placeholder="Explain the account change" name="reason" minLength={3} maxLength={400} required/></label>
        {state.error&&<small role="alert">{state.error}</small>}
        <button className="ev-btn primary" disabled={state.busy}>Confirm change</button>
      </form>
    </Dialog>}
    <div className="ev-between"><button className="ev-link" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
      Page {page}<button className="ev-link" disabled={!data.more} onClick={()=>setPage(page+1)}>Next</button></div>
  </Page>;
}

export function Rules(){
  const state=useData(["/admin/rules"]);
  const [rows=[]]=state.data;
  const [form,set]=useState(null);
  const commit=r=>save("/admin/rules"+(r.id?"/"+r.id:""),r,r.id?"PUT":"POST");
  return <Page title="Maintenance rules" summary="Published intervals apply to all registered vehicles. Pausing a rule keeps its service records." state={state}>
    {form?<form className="ev-panel ev-fields" onSubmit={e=>{
      e.preventDefault();state.run(async()=>{await commit(form);set(null)},"Rule saved.");
    }}>
      <h2>{form.id?"Edit rule":"New rule"}</h2>
      <label>Maintenance task<Suggestions options={["Battery health check","Brake inspection","Tire rotation","Coolant inspection","Charging port inspection","Cabin filter replacement"]} placeholder="Choose or enter a task" required minLength={2} maxLength={100} value={form.title} onChange={e=>set({...form,title:e.target.value})}/></label>
      <label>Repeat every (days)<Suggestions options={["7","30","60","90","180","365"]} required type="number" inputMode="numeric" step={1} min={1} max={3650} value={form.interval_days} onChange={e=>set({...form,interval_days:e.target.value})}/></label>
      <label className="ev-check"><input type="checkbox" checked={form.enabled} onChange={e=>set({...form,enabled:e.target.checked})}/>Publish to owners</label>
      <div className="ev-row"><button className="ev-btn primary">Save rule</button><button className="ev-link" type="button" onClick={()=>set(null)}>Cancel</button></div>
    </form>:<button className="ev-btn primary" onClick={()=>set({title:"",interval_days:"",enabled:true})}>Add rule</button>}
    {!form&&!rows.length&&<Empty icon="calendar" title="No rules yet" detail="Create a maintenance task and specify how often it repeats."/>}
    {rows.map(r=><section key={r.id} className="ev-between ev-panel">
      <div><strong>{r.title}</strong><small>Every {r.interval_days} days · {r.enabled?"Published":"Paused"}</small></div>
      <div className="ev-row"><button className="ev-link" disabled={!!form} onClick={()=>set(r)}>Edit</button>
        <button className="ev-btn outline" disabled={!!form} onClick={()=>state.run(()=>commit({...r,enabled:!r.enabled}),"Rule updated.")}>{r.enabled?"Pause":"Publish"}</button></div>
    </section>)}
  </Page>;
}

export function Maintenance(){
  const state=useData(["/maintenance"]);
  const [rows=[]]=state.data;
  const router=useRouter();
  const [vehicle,set]=useState("");
  const cars=new Map(rows.map(r=>[String(r.vehicle_id),[r.model_name,r.plate_number].filter(Boolean).join(" · ")]));
  const visible=rows.filter(r=>!vehicle||vehicle===String(r.vehicle_id));
  return <Shell><Page title="Maintenance" summary="Dates start from when you added the vehicle or last recorded the task. Follow your vehicle manual for service intervals." state={state}>
    {rows.length>0?<label>Vehicle<select value={vehicle} onChange={e=>set(e.target.value)}><option value="">All vehicles</option>
      {[...cars].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>:
      <Empty icon="calendar" title="No scheduled tasks" detail="Tasks appear when your garage has a vehicle and the administrator publishes maintenance rules."/>}
    <div className="ev-grid">{visible.map(r=><section className="ev-panel ev-stack" key={r.vehicle_id+"-"+r.rule_id}>
      <div className="ev-between"><h2>{r.title}</h2><Status value={r.days_left<0?"overdue":r.days_left===0?"due today":r.days_left<=14?"due soon":"scheduled"}/></div>
      <p>{cars.get(String(r.vehicle_id))} · Every {r.interval_days} days</p>
      <strong>Due {date(r.due)}</strong><small>{r.last_service?"Last recorded "+date(r.last_service):"No completion recorded yet"}</small>
      <div className="ev-row"><button className="ev-btn outline" onClick={()=>router.push("/request-mechanic?vehicle="+r.vehicle_id)}>Book service</button>
        <button className="ev-link" disabled={!!r.last_service&&r.days_left===r.interval_days} onClick={()=>{
          if(window.confirm("Record "+r.title+" as completed today for "+r.model_name+"?"))state.run(()=>save("/maintenance/"+r.vehicle_id+"/"+r.rule_id),"Service recorded.");
        }}>{r.days_left===r.interval_days&&r.last_service?"Recorded today":"Mark done"}</button></div>
    </section>)}</div>
  </Page></Shell>;
}

function StationHome(){
  const state=useData(["/stations/mine"]);
  const [rows=[]]=state.data;
  const count=status=>rows.filter(s=>s.status===status).length;
  const attention=rows.filter(s=>["closed","maintenance"].includes(s.status));
  const router=useRouter();
  return <Page title={titles.station_operator} summary="Monitor your sites and update the information drivers see." state={state}>
    <Priority icon="charge" title={rows.length?count("available")+" of "+rows.length+" stations available":"Register your first station"}
      detail={rows.length?new Set(rows.map(s=>s.city)).size+" cities · "+new Set(rows.flatMap(s=>s.connector_types)).size+" connector types":"Add the location, opening hours and supported plugs."}
      action={rows.length?"Manage stations":"Add station"} path={rows.length?"/station":"/station?new=1"}/>
    <Metrics items={["available","busy","maintenance","closed"].map((s,i)=>[["charge","clock","wrench","lock"][i],s[0].toUpperCase()+s.slice(1),count(s),"/station?status="+s])}/>
    <section className="ev-panel ev-stack"><h2>Offline stations</h2>
      {!attention.length&&<p>No stations marked closed or under maintenance.</p>}
      {attention.map(s=><button key={s.id} className="ev-task" onClick={()=>router.push("/station?site="+s.id)}>
        <span><strong>{s.name}</strong><small>{s.city}</small></span><Status value={s.status}/><Icon name="next"/></button>)}
      <button className="ev-link" onClick={()=>router.push("/station")}>Claim a public station</button>
      <button className="ev-link" onClick={()=>router.push("/station-map")}>Open network map <Icon name="arrow" size={16}/></button>
    </section>
  </Page>;
}

export function StationMap(){
  const state=useData(["/stations/mine"]);
  const [rows=[]]=state.data;
  const [selected,setSelected]=useState(null);
  const [revision,recenter]=useState(0);
  const select=id=>{setSelected(id);recenter(n=>n+1)};
  const router=useRouter();
  const pins=rows.filter(validPoint).map((s,i)=>({...s,badge:String(i+1),kind:selected===s.id?"selected":s.status==="available"?"available":"unavailable"}));
  const current=pins.find(p=>p.id===selected);
  return <Page title="Network map" summary="Select a site to check its address and update its listing." state={state}>
    {!pins.length?<Empty icon="pin" title="No mapped stations" detail="Place a pin on the map in My stations."/>:
      <GeoMap large pins={pins} focusKey={revision} focus={current} select={select} label="Green · Available    Grey · Unavailable"/>}
    {current&&<button className="ev-link" onClick={()=>select(null)}>Show all sites</button>}
    {(current?[current]:pins).map(s=><section key={s.id} className="ev-panel ev-between">
      <div><button className="ev-link" onClick={()=>select(s.id)}>{s.badge}. {s.name}</button><small>{s.address}, {s.city} · {s.status}</small></div>
      <div className="ev-row"><a className="ev-link" target="_blank" rel="noreferrer" href={directions(s.latitude,s.longitude)}>Directions ↗</a>
        <button className="ev-btn outline" onClick={()=>router.push("/station?site="+s.id)}>Manage</button></div>
    </section>)}
  </Page>;
}

export function OwnerStatements(){return <Shell><Statements/></Shell>}
export function Statements(){
  const state=useData(["/estimates"]);
  const [rows=[]]=state.data;
  const [month,setMonth]=useState("");
  const [invoice,open]=useState(null);
  const approved=rows.filter(e=>e.status==="approved"&&["completed","resolved"].includes(e.job_status));
  const visible=approved.filter(e=>!month||e.approved_at?.startsWith(month));
  return <Page title="Invoices" summary="Approved charges for completed jobs, grouped by approval date. Payment is handled separately." state={state}>
    <div className="ev-panel ev-between">
      <div><small>{visible.length} invoices · Billed total</small><h2>{money(visible.reduce((sum,e)=>sum+Number(e.total_pkr),0))}</h2></div>
      <label>Approval month<select value={month} onChange={e=>setMonth(e.target.value)}><option value="">All months</option>
        {[...new Set(approved.map(e=>e.approved_at?.slice(0,7)).filter(Boolean))].sort().reverse().map(m=><option key={m}>{m}</option>)}</select></label>
    </div>
    {!visible.length?<Empty icon="list" title="No invoices yet" detail="Approved invoices appear here when a job closes."/>:
      <div className="ev-history">{visible.map(e=><button key={e.id} onClick={()=>state.run(async()=>{
        const result=await apiRequest("/estimates/jobs/"+e.job_type+"/"+e.job_id+"/invoice");
        open(result);
      })}><Icon name="list"/><span><strong>#{e.id} · {e.category}</strong><small>{date(e.approved_at)} · {e.job_type} job #{e.job_id}</small></span>
      <strong style={{marginLeft:"auto"}}>{money(e.total_pkr)}</strong><Icon name="next" size={16}/></button>)}</div>}
    {invoice&&<Dialog title={"EV Care · Invoice #"+invoice.id} close={()=>open(null)}>
      <div className="ev-invoice ev-stack">
        <p>{invoice.job_type} job #{invoice.job_id} · {date(invoice.approved_at)}</p>
        {invoice.items.map(i=><div className="ev-between ev-line" key={i.id}>{i.label}<strong>{money(i.final_amount_pkr)}</strong></div>)}
        <div className="ev-between ev-line"><strong>Total</strong><h2>{money(invoice.final_total_pkr)}</h2></div>
        <small>Approved charges only. This invoice does not confirm payment.</small>
      </div>
      <button className="ev-btn primary" onClick={()=>window.print()}>Print or save PDF</button>
    </Dialog>}
  </Page>;
}
