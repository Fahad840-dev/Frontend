import {StationClaims} from "./web/StationClaims";
import {StationForm} from "./web/StationForm";
import {CityInput,phoneProps} from "./web/FormFields";
import {ProfilePhoto,SupportingDocument} from "./web/ApplicationMedia";
import {OfferClock} from "./web/OfferClock";
import React, {useRef, useState} from "react";
import {useFocusEffect,useLocalSearchParams,useRouter,usePathname} from "expo-router";
import {apiRequest,formatRole,ISSUE_CATEGORIES,EMERGENCY_TYPES} from "@/lib/api";
import {useSessionProfile} from "@/lib/session";
import {Icon} from "./web/Art";
import {Dialog,Empty,Refresh,Status} from "./web/Controls";
import {Shell} from "./web/Shell";
import {GeoMap,LocationPicker,directions,locateGPS as gps,validPoint} from "./web/Geo";

import {useData} from "@/lib/useData";
export {useData};

const pm="/partner-matching";
const post=(url,body,method="POST")=>apiRequest(url,{method,body:JSON.stringify(body)});
const money=n=>"PKR "+Number(n).toLocaleString("en-PK");
const label=s=>s?.replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());

export function Page({title,summary,state,children}){
  return <div className="ev-container ev-stack ev-page">
    <div className="ev-between ev-heading">
      <div><h1>{title}</h1><p>{summary}</p></div>
      <div className="ev-inline">{state.updated&&<small>Updated {state.updated.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small>}<Refresh load={state.refresh}/></div>
    </div>
    {(state.error||state.notice)&&<div role="alert" className={state.error?"ev-error":"ev-success"}>{state.error||state.notice}</div>}
    {state.loading?<div className="ev-skeleton" aria-label="Loading"/>:
      <fieldset disabled={state.busy} className="ev-stack">{children}</fieldset>}
  </div>;
}

function Field({name,form,set,k,...props}){
  const input={required:true,value:form[k]??"",onChange:e=>set({...form,[k]:e.target.value}),...props};
  if(k==="location")return <label>{name}<CityInput {...input}/></label>;
  if(k==="description"||k==="reason")return <label>{name}<textarea rows={3} {...input}/></label>;
  const attrs=props.type==="tel"?phoneProps:props.type==="number"?
    {step:1,inputMode:k==="radius"?"decimal":"numeric",max:k==="per_km_rate_pkr"?10000:5000000}:
    {autoComplete:k==="address"?"address-line1":k==="garage_name"?"organization":"off"};
  return <label>{name}<input {...attrs} {...input}/></label>;
}

function Coordinates({form,set,optional=false}){
  return <LocationPicker value={form} optional={optional} radius={Number(form.radius)||undefined}
    onPick={p=>set(old=>({...old,...p}))}/>;
}

export function Applications(){
  const state=useData(["/auth/admin/pending-staff"],undefined,true);
  const [rows=[]]=state.data;
  const [selected,select]=useState(null);
  return <Page title="Provider verification" state={state} summary="Review the submitted evidence for each role separately.">
    {!rows.length&&!state.error&&<Empty icon="check" title="All caught up" detail="Submitted applications appear here. Incomplete drafts stay with applicants."/>}
    {rows.map(p=><section className="ev-panel ev-between" key={p.id+"-"+p.requested_staff_role}>
      <div><h3>{p.full_name}</h3><p>{formatRole(p.requested_staff_role)} / {p.city}</p>
        <small>{p.email} / Submitted {new Date(p.created_at).toLocaleString()} / Revision {p.revision}</small></div>
      <button className="ev-btn primary" onClick={()=>select(p)}>Review</button>
    </section>)}
    {selected&&<Review person={selected} close={()=>select(null)} refresh={state.refresh}/>}
  </Page>;
}

function Review({person,close,refresh}){
  const role=person.requested_staff_role;
  const state=useData(["/auth/admin/application/"+person.id+"/"+role]);
  const [row]=state.data;
  const item=row?.application;
  const [decision,choose]=useState("");
  return <Dialog title={formatRole(role)+" review"} close={()=>{if(!state.busy)close()}}>
    {state.error&&<p role="alert" className="ev-error">{state.error}</p>}
    {state.loading&&<p>Loading application...</p>}
    {item&&<form className="ev-fields" onSubmit={e=>{
      e.preventDefault();
      const note=new FormData(e.currentTarget).get("note");
      state.run(async()=>{
        await post("/auth/admin/staff-approval",{user_id:person.id,role,revision:row.revision,decision,note});
        close();await refresh();
      });
    }}>
      <div className="ev-row">
        <ProfilePhoto value={item.photo}/>
        <div><h3>{item.full_name}</h3><small>{person.email} / {item.phone}</small>
          <p>{person.is_verified?"Email verified":"Email unverified"}</p></div>
      </div>
      <strong>{item.business||"Independent mechanic"}</strong>
      {item.experience!=null&&<small>{item.experience} years of experience</small>}
      {role==="mechanic"&&<>
        {item.training&&<p>Training / {item.training}</p>}
        {item.evidence&&<p>Supporting document / {item.evidence}</p>}
        {item.specialty&&<p>Specialty / {item.specialty}</p>}
        {item.tools&&<p>Tools / {item.tools}</p>}
      </>}
      <p>{item.details}</p><p>{item.address}, {item.city}</p>
      <GeoMap label="Service location" pins={[{latitude:item.latitude,longitude:item.longitude,name:item.city,badge:"S"}]}/>
      <details><summary>View supporting document</summary><SupportingDocument value={item.credential}/></details>
      <label>Decision<select required value={decision} onChange={e=>choose(e.target.value)}>
        <option value="">Choose a decision</option><option value="approved">Approve</option>
        <option value="needs_info">Request more information</option><option value="declined">Reject</option>
      </select></label>
      <label>Feedback to applicant{decision==="approved"?" (optional)":""}<textarea rows={3} placeholder="Explain the decision or what needs updating" name="note" required={decision!=="approved"} minLength={3} maxLength={500}/></label>
      <button className="ev-btn primary" disabled={state.busy||!decision}>Save decision</button>
    </form>}
  </Dialog>;
}

function Capabilities({value,update,road}){
  return <fieldset className="ev-options"><legend>Services I can provide</legend>
    <div className="ev-row">{["mechanic","battery_swap","towing"].map(k=><label key={k} className="ev-check">
      <input type="checkbox" checked={value.includes(k)} onChange={e=>update(e.target.checked?[...value,k]:value.filter(x=>x!==k))}/>{label(k)}
    </label>)}</div>
    <small>{value.length?road?"Choose only services your roadside vehicle can handle.":"Battery swaps require a battery rate. Towing requires a general rate. Workshops must also enable the category in Garage.":"Select at least one service."}</small>
  </fieldset>
}

export function Availability({state,base={},rates=[],role,garage}){
  const router=useRouter();
  const [point,setPoint]=useState({});
  const [choice,choose]=useState("general");
  const road=role==="roadside_partner";
  const shop=role==="partner";
  const categories=ISSUE_CATEGORIES.filter(c=>!shop||garage?.services?.includes(c.value));
  const category=road?"roadside":categories.find(c=>c.value===choice)?.value??categories[0]?.value;
  const active=rates.filter(r=>road?r.category==="roadside":categories.some(c=>c.value===r.category));
  const starter={category,service_price_pkr:road?1500:categories.find(c=>c.value===category)?.defaultBudget,
    minimum_travel_fee_pkr:200,per_km_rate_pkr:30};
  const capabilities=point.capabilities??base.capabilities??["mechanic"];
  const radius=base.service_radius_km??50;
  const ready=base.is_available&&active.length>0&&(!shop||garage?.is_available);
  return <section className="ev-panel ev-stack">
    <div className="ev-between">
      <div><h2>{base.busy?"Busy / Reserved":ready?"Online · "+radius+" km":"Receive nearby requests"}</h2>
        {ready&&<small>{capabilities.map(label).join(" / ")}</small>}
        <small>{active.length?active.map(r=>label(r.category)).join(" · "):"Choose your first service rate"}</small></div>
      <div className="ev-row">
        <button className="ev-link" onClick={()=>router.push("/pricing")}>Coverage & rates</button>
        {base.is_available&&<button className="ev-btn outline" onClick={()=>state.run(()=>post("/estimates/provider/offline"),"Offline. Assigned jobs remain available.")}>Go offline</button>}
      </div>
    </div>
    {shop&&!garage?.is_available?<button className="ev-btn outline" onClick={()=>router.push("/partner-garage")}>Manage garage</button>:
      !ready&&<form className="ev-fields" onSubmit={e=>{
        e.preventDefault();
        state.run(async()=>{
          if(!active.length)await post("/estimates/pricing/me",starter,"PUT");
          await post("/estimates/provider/profile",{base_latitude:point.latitude,base_longitude:point.longitude,
            service_radius_km:radius,is_available:true,capabilities},"PUT");
          setPoint({});
        },"Online. Nearby requests appear automatically.");
      }}>
        {!active.length&&<>
          {!road&&<label>Service<select value={category} onChange={e=>choose(e.target.value)}>
            {categories.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}
          </select></label>}
          <small>Going online saves {label(category)} at {money(starter.service_price_pkr)} plus PKR 30/km (PKR 200 minimum travel). Customize in Coverage & rates.</small>
        </>}
        <Capabilities value={capabilities} road={road} update={capabilities=>setPoint({...point,capabilities})}/>
        <Coordinates form={point} set={setPoint}/>
        <button className="ev-btn primary" disabled={!capabilities.length||!category||!validPoint(point)}>Go online within {radius} km</button>
      </form>}
  </section>;
}

export function Pricing(){
  const {profile}=useSessionProfile();
  const road=profile?.role==="roadside_partner";
  const state=useData(["/estimates/provider/profile","/estimates/pricing/me"]);
  const [base,rates=[]]=state.data;
  const [f,set]=useState(null);
  const [category,choose]=useState(road?"roadside":"general");
  const [price,change]=useState({});
  const form=f??{latitude:base?.is_available?base.base_latitude:undefined,longitude:base?.is_available?base.base_longitude:undefined,radius:base?.service_radius_km??50};
  const capabilities=form.capabilities??base?.capabilities??["mechanic"];
  const rate={...rates.find(p=>p.category===category),...price};
  function saveBase(is_available){
    state.run(async()=>{await post("/estimates/provider/profile",{
      base_latitude:form.latitude,base_longitude:form.longitude,service_radius_km:form.radius,is_available,capabilities
    },"PUT");set(null)},is_available?"Coverage saved. You’re online.":"You’re offline.");
  }
  return <Page title="Coverage & rates" summary="Your dispatch base is shared across provider roles. Going offline stops new matches." state={state}>
    <div className="ev-grid">
      <form className="ev-panel ev-fields" onSubmit={e=>{e.preventDefault();saveBase(true)}}>
        <div className="ev-between"><h2>Dispatch base</h2><Status value={base?.is_available?"online":"offline"}/></div>
        <Capabilities value={capabilities} road={road} update={capabilities=>set({...form,capabilities})}/>
        <Coordinates form={form} set={update=>set(typeof update==="function"?update(form):update)}/>
        <Field form={form} set={set} name="Service radius (km)" k="radius" type="number" min={0.1} max={500} step="any"/>
        <div className="ev-row"><button className="ev-btn primary" disabled={!capabilities.length||!validPoint(form)}>Save & go online</button>
          {base?.is_available&&<button type="button" className="ev-btn outline" onClick={()=>state.run(()=>post("/estimates/provider/offline"),"You’re offline.")}>Go offline</button>}</div>
      </form>
      <form className="ev-panel ev-fields" onSubmit={e=>{
        e.preventDefault(); state.run(()=>post("/estimates/pricing/me",{...rate,category},"PUT"),"Rate saved.");
      }}>
        <h2>Service rates</h2>
        {!road&&<label>Service category<select value={category} onChange={e=>{choose(e.target.value);change({})}}>
          {ISSUE_CATEGORIES.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}
        </select></label>}
        {[["service_price_pkr","Service fee"],["minimum_travel_fee_pkr","Minimum transport fee"],["per_km_rate_pkr","Rate per km"]].map(([k,name])=>
          <Field key={k} form={rate} set={change} name={name+" (PKR)"} k={k} type="number" min={0}/>)}
        {["service_price_pkr","minimum_travel_fee_pkr","per_km_rate_pkr"].every(k=>rate[k]!==""&&Number(rate[k])>=0)&&
          <div className="ev-locate"><small>Estimated total for a 10 km trip</small>
            <strong>{money(Number(rate.service_price_pkr)+Math.max(Number(rate.minimum_travel_fee_pkr),10*Number(rate.per_km_rate_pkr)))}</strong></div>}
        <button className="ev-btn primary">Save rate</button>
      </form>
    </div>
    {!!rates.length&&<section className="ev-panel ev-stack"><h2>Account rates</h2>{rates.map(r=><div key={r.category} className="ev-between"><strong>{label(r.category)}</strong><p>{money(r.service_price_pkr)} service · {money(r.per_km_rate_pkr)}/km · {money(r.minimum_travel_fee_pkr)} minimum</p>
      {(r.category==="roadside")===road&&<button className="ev-link" onClick={e=>{choose(r.category);change({});e.currentTarget.closest(".ev-page").querySelector(".ev-grid form:last-child")?.scrollIntoView({block:"center"})}}>Edit rate</button>}</div>)}</section>}
  </Page>;
}

function Sharing({sid}){
  const [interval,choose]=useState(20);
  const [mode,start]=useState("");
  const [message,say]=useState("");
  useFocusEffect(React.useCallback(()=>{
    if(!mode)return;
    let stopped=false,running=false,timer;
    const controller=new AbortController();
    function stop(){
      stopped=true;clearTimeout(timer);controller.abort();
      window.removeEventListener("online",send);
      document.removeEventListener("visibilitychange",send);
    }
    async function send(){
      if(stopped||running)return;
      clearTimeout(timer);
      if(document.hidden)return;
      running=true;
      try{
        if(!navigator.onLine){
          say("Offline. A fresh position will be sent on reconnect.");
          return;
        }
        say("Getting a precise position…");
        const {latitude,longitude,accuracy_meters}=await gps();
        if(stopped||document.hidden)return;
        const result=await apiRequest("/tracking/sessions/"+sid+"/location",{
          method:"PATCH",signal:controller.signal,body:JSON.stringify({latitude,longitude,accuracy_m:accuracy_meters})
        });
        if(stopped)return;
        const arrived=result.status==="arrived";
        say(arrived?"Arrival detected. Sharing stopped.":"Shared at "+new Date().toLocaleTimeString());
        if(arrived||mode==="once"){stop();start("")}
      }catch(error){
        if(stopped)return;
        say(error.message);
        if(mode==="once"||error.status!==0){stop();start("")}
      }finally{
        running=false;
        if(!stopped&&!document.hidden)timer=setTimeout(send,interval*1000);
      }
    }
    window.addEventListener("online",send);
    document.addEventListener("visibilitychange",send);
    void send();
    return ()=>{stop();start("")};
  },[sid,mode,interval]));
  return <div className="ev-locate ev-stack">
    <div className="ev-row">
      {mode?<button className="ev-btn outline" onClick={()=>{start("");say("")}}>Stop sharing</button>:<>
        <button className="ev-link" onClick={()=>start("once")}>Share current position</button>
        <select aria-label="GPS update frequency" style={{width:"auto"}} value={interval} onChange={e=>choose(Number(e.target.value))}>
          {[10,20,30,60].map(n=><option key={n} value={n}>Every {n}s</option>)}
        </select>
        <button className="ev-btn primary" onClick={()=>start("auto")}>Start live sharing</button>
      </>}
    </div>
    <small role="status">{mode==="auto"?"Live sharing on · ":""}{message}</small>
    <small>Keep this page visible. Sharing pauses in the background and stops when you leave the page or arrive.</small>
  </div>;
}

function Eta({session}){
  if(session.status!=="en_route"||session.eta_seconds==null)return null;
  if(session.last_update_at&&Date.now()-Date.parse(session.last_update_at)>90000)return <small>Position outdated · waiting for GPS</small>;
  return <strong>ETA {Math.ceil(session.eta_seconds/60)} min {session.eta_approximate?"· Approximate":session.eta_approximate===false?"· Traffic aware":""}</strong>;
}

function Job({kind,id,owner,estimates,run}){
  const e=estimates.find(x=>x.job_type===kind&&x.job_id===id);
  const [f,set]=useState({});
  const {data:[t],error}=useData(["/tracking/sessions/by-job/"+kind+"/"+id],kind,true);
  const url="/estimates/"+e?.id+"/";
  return <>
    {error&&<small role="alert">{error}</small>}
    {t&&<div className="ev-between">
      <div className="ev-row"><Icon name="pin" size={18}/>Journey <Status value={t.status}/>
        <Eta session={t}/></div>
      {t.current_lat!=null&&<a className="ev-link" href={directions(t.current_lat,t.current_lng)} target="_blank" rel="noreferrer">Last position · {new Date(t.last_update_at).toLocaleTimeString()} ↗</a>}
    </div>}
    {!owner&&t?.status==="en_route"&&<Sharing key={t.id} sid={t.id}/>}
    {t?.destination_lat!=null&& !["completed","cancelled","stopped"].includes(t.status)&&
      <GeoMap label={t.current_lat==null?"D · Destination":"D · Destination   P · Last shared provider location"}
        pins={[{latitude:t.destination_lat,longitude:t.destination_lng,name:"Destination",badge:"D"},
          {latitude:t.current_lat,longitude:t.current_lng,name:"Last shared provider location",kind:"provider",badge:"P"}]}/>}
    <div className="ev-locate ev-stack">
      <div className="ev-between"><strong>{e?.version>1?"Revision "+e.version:"Cost estimate"}</strong>
        {e&&<Status value={e.revision_requested_at?"revision requested":e.status}/>}
      </div>
      {e&&<>
        <div className="ev-between">Transport · {Number(e.distance_km).toFixed(1)} km<span>{money(e.travel_charge_pkr)}</span></div>
        <div className="ev-between">Service<span>{money(e.service_charge_pkr)}</span></div>
        <div className="ev-total ev-between"><b>Total</b><strong>{money(e.total_pkr)}</strong></div>
        {e.revision_reason&&<p>{e.revision_reason}</p>}
      </>}
      <small>Damage repairs are agreed separately with the technician.</small>
      {!e&&(owner?<button className="ev-btn primary" onClick={()=>run(()=>post("/estimates",{job_type:kind,job_id:id}))}>Calculate charges</button>:<p>Waiting for the owner to review charges.</p>)}
      {owner&&e?.status==="pending"&&<div className="ev-row">{["approve","request-revision","reject"].map(action=>
        <button className={"ev-btn "+(action==="approve"?"primary":"outline")} key={action} onClick={()=>run(()=>post(url+action))}>
          {action==="approve"?"Approve "+money(e.total_pkr):label(action.replace("-"," "))}
        </button>)}</div>}
      {!owner&&e?.status==="rejected"&&<form className="ev-fields" onSubmit={event=>{
        event.preventDefault();run(()=>post(url+"revisions",f),"Revision sent for approval.");
      }}>
        <div className="ev-grid">
          <Field name="Transport (PKR)" form={f} set={set} k="travel_charge_pkr" type="number" min={0}/>
          <Field name="Service (PKR)" form={f} set={set} k="service_charge_pkr" type="number" min={0}/>
        </div>
        <Field name="Reason for revision" form={f} set={set} k="reason" maxLength={500}/>
        <button className="ev-btn primary">Send revised estimate</button>
      </form>}
    </div>
  </>;
}

function RequestForm({road,vehicles,submit,vehicle,minimums=[]}){
  const {profile}=useSessionProfile();
  const [f,set]=useState({service_kind:"mechanic",category:"general",emergency_type:"breakdown",contact_phone:profile?.phone||"",offer_pkr:String(Math.max(5000,minimums.find(r=>r.category==="general")?.minimum_pkr||0))});
  const selected=vehicles.find(x=>x.id===Number(f.vehicle_id??vehicle))??vehicles[0];
  const category=ISSUE_CATEGORIES.find(x=>x.value===f.category);
  const minimum=minimums.find(r=>r.category===f.category)?.minimum_pkr??category?.minBudget;
  const field=(name,k,props={})=><Field {...{form:f,set,name,k}} {...props}/>;
  return <form className="ev-panel ev-fields" onSubmit={e=>{
    e.preventDefault();
    submit({...f,scheduled_at:f.scheduled_at?new Date(f.scheduled_at).toISOString():undefined,vehicle_id:selected?.id});
  }}>
    <div><h2>{road?"Request help":"Book a service"}</h2><p>{road?"The first team to accept gets the call. Review the total before departure. Unanswered calls close after 30 minutes.":"Reserve an hour or leave the time flexible for 24 hours. Unmatched requests close when the search ends. Compare offers from mechanics and workshops."}</p></div>
    <label>Service needed<select value={f.service_kind} onChange={e=>{
      const service_kind=e.target.value;
      const category=service_kind==="battery_swap"?"battery":"general";
      set({...f,service_kind,category,offer_pkr:String(Math.max(5000,minimums.find(r=>r.category===category)?.minimum_pkr||0))});
    }}><option value="mechanic">Mechanic</option><option value="battery_swap">Battery swap</option><option value="towing">Towing</option></select></label>
    {road?field("Offer (PKR, excluding travel)","offer_pkr",{type:"number",min:1,max:5000000}):
      <label>Preferred appointment (optional, local time)<input type="datetime-local" value={f.scheduled_at||""}
        min={new Date(Date.now()-new Date().getTimezoneOffset()*60000+60000).toISOString().slice(0,16)}
        onChange={e=>set({...f,scheduled_at:e.target.value})}/></label>}
    {!!vehicles.length&&<label>Vehicle<select value={selected?.id} onChange={e=>set({...f,vehicle_id:e.target.value})}>
      {vehicles.map(v=><option key={v.id} value={v.id}>{v.model_name} {v.plate_number}</option>)}
    </select></label>}
    {field("Contact phone","contact_phone",{type:"tel",minLength:7,maxLength:25,placeholder:"+92 300 1234567"})}
    {road?<><label>What happened?<select value={f.emergency_type} onChange={e=>set({...f,emergency_type:e.target.value})}>
      {EMERGENCY_TYPES.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}
    </select></label>
    </>:<>
      {f.service_kind==="mechanic"&&<label>Service category<select value={f.category} onChange={e=>{
        const item=ISSUE_CATEGORIES.find(x=>x.value===e.target.value);
        set({...f,category:item.value,offer_pkr:String(Math.max(item.defaultBudget,minimums.find(r=>r.category===item.value)?.minimum_pkr||0))});
      }}>{ISSUE_CATEGORIES.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></label>}
      {field("Request title","title",{minLength:3,maxLength:120,placeholder:"e.g. Brake inspection"})}
      <div className="ev-grid">{field("City or area","location",{minLength:2,maxLength:100,placeholder:"e.g. Lahore"})}
        {field("Service offer (PKR, minimum "+minimum+", excluding travel)","offer_pkr",{type:"number",min:minimum,max:5000000})}</div>
    </>}
    <label>{road?"Notes (optional)":"Describe the problem"}<textarea rows={3} required={!road} minLength={road?0:5} maxLength={road?600:1000}
      placeholder={road?"Landmarks or details to help the provider":"What should the technician check?"}
      onChange={e=>set({...f,[road?"notes":"description"]:e.target.value})}/></label>
    <Coordinates form={f} set={set}/>
    <button className="ev-btn primary" disabled={!validPoint(f)}>{road?"Request roadside help":"Find providers"}<Icon name="arrow" size={17}/></button>
  </form>;
}

export function Roadside(){return <Owner road/>}
function OfferComparison({rows,issue,run}){
  const offers=rows.filter(o=>o.status==="offered").map(o=>{
    const travel=o.travel_pkr??Math.max(o.minimum_travel_fee_pkr,Math.round(o.per_km_rate_pkr*o.distance_km));
    return {...o,travel,total:Number(o.service_price_pkr)+travel};
  }).sort((a,b)=>a.total-b.total);
  const waiting=rows.filter(o=>o.status==="pending").length;
  return <>
    <div className="ev-between"><strong>{offers.length} offers · {waiting} waiting</strong><small>Your offer {money(issue.offer_pkr)}</small></div>
    {offers.map(o=><div className="ev-offer ev-stack" key={o.id}>
      <div><strong>{o.provider_name}</strong> {o.provider_verified&&<span className="ev-status">Verified provider</span>}<small>{o.job_type==="partner"?"Garage":"Mobile mechanic"} · {Number(o.distance_km).toFixed(1)} km · <OfferClock expires={o.expires_at}/></small></div>
      <div className="ev-between"><div><strong>Approx. {money(o.total)}</strong>
        <small>{money(o.service_price_pkr)} service + {money(o.travel)} travel</small>
        {o.service_price_pkr>issue.offer_pkr&&<small className="danger">Counteroffer</small>}</div>
        <button className="ev-btn primary" onClick={()=>{
          if(window.confirm("Choose "+o.provider_name+"? This closes other offers. You will review charges separately."))run(()=>post(pm+"/issues/"+issue.id+"/select/"+o.id));
        }}>Select offer</button>
      </div>
    </div>)}
    {issue.status==="bidding"&&issue.search_until&&<div className="ev-live">
      <OfferClock expires={issue.search_until} search/>
    </div>}
    <small>{offers.length?"Travel is included. Review the charges before work starts.":waiting?"Waiting for providers to respond.":issue.status==="bidding"&&Date.parse(issue.search_until)>Date.now()?"Newly available providers can still respond.": "Search again to invite nearby providers."}</small>
  </>;
}
export function Owner({road=false}){
  const router=useRouter();
  const {vehicle,request,create:openForm}=useLocalSearchParams();
  const state=useData(road?["/emergency","/estimates","/vehicles"]:["/issues",pm+"/offers","/estimates","/vehicles","/pricing/minimums"],undefined,true);
  const [jobs=[],offers=[],estimates=[],vehicles=[]]=road
    ? [state.data[0], [], state.data[1], state.data[2]]
    : state.data;
  const [tab,setTab]=useState("Current");
  const [focus,select]=useState(null);
  const [formKey,reset]=useState(0);
  const [showForm,show]=useState(null);
  const {run}=state;
  const closed=j=>["cancelled","resolved"].includes(j.status);
  const highlighted=focus??Number(request);
  const chosen=jobs.find(j=>j.id===highlighted);
  const history=chosen?closed(chosen):tab==="History";
  const visible=jobs.filter(j=>closed(j)===history).sort((a,b)=>Number(b.id===highlighted)-Number(a.id===highlighted));
  const editing=showForm??(openForm==="1"||!!vehicle||!jobs.length);
  async function match(id,point){
    const r=await post(pm+"/issues/"+id+"/match",point);
    const count=r.active_matches??r.total_matches;
    state.say(count?count+" provider"+(count===1?" has":"s have")+" your booking.":"Searching until the appointment or the end of your flexible window.");
  }
  async function create(form){
    const row=await post(road?"/emergency":"/issues",form);
    select(row.id);show(false);setTab("Current");reset(k=>k+1);
    if(!road)await match(row.id,{latitude:form.latitude,longitude:form.longitude});
    else state.say("Roadside request sent.");
  }
  return <Shell>
    <Page title={road?"Roadside help":"Service bookings"} state={state}
      summary={road?"Request assistance and track your provider.":"Manage offers, estimates and work in progress."}>
      <div className="ev-between">
        <div className="ev-tabs">{["Current","History"].map(t=><button key={t} aria-pressed={history===(t==="History")} onClick={()=>{select(0);setTab(t)}}>{t}</button>)}</div>
        <button className={"ev-btn "+(editing?"outline":"primary")} onClick={()=>show(!editing)}>
          <Icon name={editing?"close":"plus"} size={17}/>{editing?"Close form":road?"Request help":"New booking"}
        </button>
      </div>
      <div className={editing?"ev-split":"ev-single"}>
        {editing&&<RequestForm key={formKey} minimums={state.data[4]} {...{vehicles,vehicle,road}} submit={f=>run(()=>create(f))}/>}
        <div className="ev-stack">
          {!visible.length&&!state.error&&<Empty icon={road?"road":"list"} title={history?"No past requests":"No active requests"} detail={history?"Completed and cancelled requests appear here.":"Your requests and provider updates will appear here."}/>}
          {visible.map(j=>{
            const rows=offers.filter(o=>o.issue_id===j.id);
            const winner=rows.find(o=>["accepted","in_progress","completed"].includes(o.status));
            const active=road?j.assigned_partner_id:winner;
            const canCancel=!closed(j)&&winner?.status!=="in_progress"&&(!j.journey||j.journey==="assigned");
            return <article key={j.id} className={"ev-panel ev-stack "+(highlighted===j.id?"ev-highlight":"")}>
              <div className="ev-between"><small>#{j.id} · {new Date(j.created_at).toLocaleDateString()}</small><Status value={winner?.status||j.status}/></div>
              <div><strong>{label(j.service_kind||"mechanic")} / {road?"Urgent":j.scheduled_at?new Date(j.scheduled_at).toLocaleString():"Flexible"}</strong><h2>{j.title||label(j.emergency_type)}</h2><p>{[j.vehicle_name,j.location,j.notes||j.description].filter(Boolean).join(" · ")}</p></div>
              {!road&&!winner&&!closed(j)&&<>
                <OfferComparison rows={rows} issue={j} run={run}/>
                <button className="ev-link" onClick={()=>run(async()=>match(j.id,j.status==="open"&&!j.has_location?await gps():undefined))}>{j.status==="open"?(j.has_location?"Retry search":"Search near me"):"Find more providers"}</button>
              </>}
              {road&&j.status==="active"&&<>
                {j.offer_pkr!=null&&<strong>Searching now / {money(j.offer_pkr)} plus travel</strong>}
                {j.quotes?.map(q=><div key={q.provider_id} className="ev-offer ev-stack">
                  <strong>{q.full_name} / {Number(q.distance_km).toFixed(1)} km</strong>
                  <OfferClock expires={q.expires_at}/>
                  <button disabled={state.busy} className="ev-btn primary" onClick={()=>run(()=>post("/roadside/requests/"+j.id+"/select",{provider_id:q.provider_id,service_pkr:q.service_pkr}),"Roadside team assigned.")}>Choose {money(q.service_pkr)} + travel</button>
                </div>)}
                <GeoMap label="Roadside pickup" pins={[{...j,name:"Roadside pickup",badge:"D"}]}/>
                <button className="ev-link" onClick={()=>run(async()=>post("/emergency/"+j.id+"/location",await gps(),"PATCH"),"Location updated.")}><Icon name="gps"/>Update location</button></>}
              {!!active&&j.status==="resolved"&&<button className="ev-link" onClick={()=>router.push("/invoices")}>View invoices</button>}
              {!!active&&!closed(j)&&<>
                <h3>{j.provider_name||winner?.provider_name}</h3>{(j.provider_verified||winner?.provider_verified)&&<span className="ev-status">Verified provider</span>}
                {!road&&winner?.contact&&<a className="ev-link" href={"tel:"+winner.contact.replace(/[^0-9+]/g,"")}>Call provider</a>}
                <button className="ev-link" onClick={()=>router.push({pathname:"/tracking",params:{kind:road?"roadside":winner.job_type,job:road?j.id:winner.id,request:j.id}})}>Open journey <Icon name="arrow" size={16}/></button>
                <Job owner kind={road?"roadside":winner.job_type} id={road?j.id:winner.id} estimates={estimates} run={run}/>
              </>}
              {canCancel&&<button className="ev-link danger" onClick={()=>{
                if(window.confirm("Cancel request #"+j.id+"?"))run(()=>road?post("/emergency/"+j.id+"/status",{status:"cancelled"},"PATCH"):post(pm+"/issues/"+j.id+"/cancel"),"Request cancelled.");
              }}>Cancel request</button>}
            </article>;
          })}
        </div>
      </div>
    </Page>
  </Shell>;
}

export function Provider(){
  const {profile}=useSessionProfile();
  const pathName=usePathname();
  const {job}=useLocalSearchParams();
  const history=pathName==="/history";
  const assigned=pathName==="/jobs";
  const queue=!history&&!assigned;
  const road=profile?.role==="roadside_partner";
  const state=useData([road?"/roadside/requests":pm+"/dashboard","/estimates",
    ...(queue?["/estimates/provider/profile","/estimates/pricing/me"]:[])],profile?.role,!history,queue);
  const [data,estimates=[],base,rates]=state.data;
  const rows=(road?data:data?.requests)||[];
  const activeJobs=rows.filter(j=>["assigned","dispatched","accepted","in_progress"].includes(j.status));
  const router=useRouter();
  const [search,find]=useState("");
  const [tab,setTab]=useState("All");
  const [quotes,setQuotes]=useState({});
  const outcomes={claimed:"Claimed by another provider",expired:"Invitation expired",unavailable:"Outside current coverage or availability",declined:"Declined",other_selected:"Owner chose another provider",cancelled:"Request cancelled"};
  const inSection=rows.filter(j=>history?["completed","resolved"].includes(j.status):
    assigned?["assigned","dispatched","accepted","in_progress"].includes(j.status):
    ["active","pending","offered"].includes(j.status)||Object.hasOwn(outcomes,j.status));
  const visible=inSection.filter(j=>(!queue||tab==="All"||j.status===(tab==="Sent"?"offered":"pending"))&&
    [j.id,j.title,j.emergency_type,j.category,j.model_name,j.location,j.status,j.journey].join(" ").replaceAll("_"," ").toLowerCase().includes(search.toLowerCase().trim()))
    .sort((a,b)=>Number(b.id===Number(job))-Number(a.id===Number(job))||Number(!!outcomes[a.status])-Number(!!outcomes[b.status])||(road&&queue?Number(b.emergency_type==="accident")-Number(a.emergency_type==="accident")||a.distance_km-b.distance_km:0));
  const {run}=state;
  return <Page title={history?"Job history":assigned?"Active jobs":road?"Roadside dispatch":profile?.role==="partner"?"Booking requests":"Service requests"} state={state}
    summary={history?"Completed jobs and final charges.":assigned?"Check approval, share your position and update job progress.":road?"Accident calls first, then nearest pickups.":"Respond to new requests and follow your offers."}>
    {queue&&<Availability {...{state,base,rates}} role={profile?.role} garage={data?.garage}/>}
    {queue&&activeJobs.length>0&&<div className="ev-panel ev-between" role="status">
      <strong>{activeJobs.length} active {activeJobs.length===1?"job":"jobs"}</strong>
      <button className="ev-btn primary" onClick={()=>router.push("/jobs")}>Open active jobs <Icon name="arrow" size={16}/></button>
    </div>}
    <div className="ev-between">
      <input type="search" aria-label="Search jobs" style={{flex:"1 1 180px"}} value={search} onChange={e=>find(e.target.value)} placeholder="Search by job, service or area"/>
      {queue&&!road&&<div className="ev-tabs">{["All","New","Sent"].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>}
      {queue&&profile?.role==="partner"&&(data?.garage?
        <button className="ev-btn outline" onClick={()=>run(()=>post(pm+"/garage/availability",{is_available:!data.garage.is_available},"PATCH"))}>{data.garage.is_available?"Pause garage":"Resume garage"}</button>:
        <button className="ev-btn primary" onClick={()=>router.push("/partner-garage")}>Register garage</button>)}
    </div>
    {!visible.length&&!state.error&&<section className="ev-stack"><Empty icon="list" title={inSection.length?"No matching results":history?"No completed jobs":assigned?"No active jobs":"No requests yet"} detail={inSection.length?"Try another search or filter.":queue?"Check your coverage and service rates to receive requests.":history?"Finished jobs will appear here.":"Assigned work will appear here."}/>
      {queue&&<button className="ev-link" onClick={()=>router.push("/pricing")}>Review coverage & rates <Icon name="arrow" size={16}/></button>}
    </section>}
    <div className="ev-grid ev-work">{visible.map(j=>{
      const path=(road?"/roadside":pm)+"/requests/"+j.id+"/";
      const quote=quotes[j.id]??"";
      const validQuote=quote===""||(/^\d+$/.test(quote)&&Number(quote)<=5000000&&(!road||Number(quote)>0));
      const next=road?({assigned:"en_route",en_route:"arrived",arrived:"completed"})[j.journey]:({accepted:"in_progress",in_progress:"completed"})[j.status];
      const kind=road?"roadside":profile?.role;
      const approved=estimates.find(e=>e.job_type===kind&&e.job_id===j.id)?.status==="approved";
      const estimate=estimates.find(e=>e.job_type===kind&&e.job_id===j.id);
      return <article className={"ev-panel ev-stack "+(j.id===Number(job)?"ev-highlight":"")} key={j.id}>
        <div className="ev-between"><small>Request #{j.id}</small><Status value={j.journey||j.status}/></div>
        <div><strong>{label(j.service_kind||"mechanic")} / {road?"Urgent":j.scheduled_at?new Date(j.scheduled_at).toLocaleString():"Flexible"}</strong><h2>{j.title||label(j.emergency_type)}</h2>
          <p>{[j.model_name,j.category,j.location,j.phone,j.distance_km!=null?Number(j.distance_km).toFixed(1)+" km":""].filter(Boolean).join(" · ")}</p></div>
        {j.description&&<p>{j.description}</p>}
        {j.offer_pkr!=null&&<strong>Budget · {money(j.offer_pkr)}</strong>}
        {queue&&j.service_price_pkr!=null&&<div className="ev-locate">
          <strong>Your rate · {money(j.service_price_pkr)}</strong><small>Plus {money(j.per_km_rate_pkr)}/km · {money(j.minimum_travel_fee_pkr)} minimum transport</small>
        </div>}
        {queue&&!outcomes[j.status]&&j.expires_at&&<OfferClock expires={j.expires_at}/>}
        {assigned&&j.phone&&<a className="ev-link" href={"tel:"+j.phone.replace(/[^0-9+]/g,"")}>Call owner</a>}
        {assigned&&j.destination_lat!=null&&<a className="ev-link" target="_blank" rel="noreferrer" href={directions(j.destination_lat,j.destination_lng)}>Get directions ↗</a>}
        {queue&&j.counter_pkr&&<strong>Counteroffer sent / {money(j.counter_pkr)}</strong>}
        {queue&&(j.status==="pending"||(j.status==="active"&&j.offer_pkr))&&<label>Counteroffer (PKR, service only)
          <input type="number" min={road?1:0} inputMode="numeric" max="5000000" step="1" placeholder="Leave blank to accept the offer" value={quote}
            onChange={e=>setQuotes(old=>({...old,[j.id]:e.target.value}))}/>
          {!validQuote&&<small>Enter a whole amount from {road?1:0} to 5,000,000.</small>}
        </label>}
        {outcomes[j.status]?<p>{outcomes[j.status]}</p>:history?<div className="ev-between"><strong>{approved?money(estimate.total_pkr):"No approved charges"}</strong>
          {approved&&<button className="ev-link" onClick={()=>router.push("/statements")}>View invoices</button>}</div>:
        ["pending","active"].includes(j.status)?<div className="ev-row">{["accept","decline"].map(a=>
          <button key={a} disabled={state.busy||(a==="accept"&&!validQuote)} className={"ev-btn "+(a==="decline"?"outline":"primary")} onClick={()=>run(async()=>{
            if(road&&quote&&a==="accept"){await post(path+"counter",{service_pkr:Number(quote)});setQuotes(old=>({...old,[j.id]:""}));return;}
            if(road)await post(path+a);else await post(path+"decision",{decision:a==="accept"?"accepted":"declined",service_pkr:a==="accept"?Number(quote||j.offer_pkr):undefined},"PATCH");
            if(road&&a==="accept")router.push("/jobs?job="+j.id);
          },a==="decline"?"Request declined.":road?(quote?"Counteroffer sent for 90 seconds.":"Call accepted."):"Offer sent to the owner.")}>
            {a==="accept"&&(!road||j.offer_pkr)?(quote?"Send counteroffer":"Accept offer"):label(a)}
          </button>)}</div>:j.status==="offered"?<p>Sent {money(j.service_price_pkr)} for service. Waiting for owner selection.</p>:<>
          <Job kind={kind} id={j.id} estimates={estimates} run={run}/>
          {next==="in_progress"&&Date.parse(j.scheduled_at)>Date.now()?<small>Start work at {new Date(j.scheduled_at).toLocaleString()}</small>:next&&approved&&<button className="ev-btn primary" onClick={()=>run(()=>post(path+"status",{status:next},"PATCH"))}>
            {{en_route:"Start journey",in_progress:"Start work",arrived:"Mark arrival",completed:"Complete job"}[next]}
          </button>}
        </>}
      </article>;
    })}</div>
  </Page>;
}

export function GarageProfile(){
  const state=useData([pm+"/dashboard"]);
  const garage=state.data[0]?.garage;
  const [form,set]=useState({services:[]});
  const [editing,edit]=useState(false);
  const router=useRouter();
  return <Page title="Garage profile" summary="Your workshop details and supported services." state={state}>
    {garage&&!editing?<article className="ev-panel ev-stack">
      <div className="ev-between"><h2>{garage.garage_name}</h2><Status value={garage.is_available?"available":"offline"}/></div>
      {garage.description&&<p>{garage.description}</p>}
      <div className="ev-row"><Icon name="pin"/>{garage.address} · {garage.location}</div>
      {validPoint(garage)&&<GeoMap label="Garage location" pins={[{...garage,name:garage.garage_name,badge:"G"}]}/>}
      <div className="ev-row"><Icon name="phone"/>{garage.phone}</div>
      <div className="ev-row">{garage.services?.map(s=><Status key={s} value={s}/>)}</div>
      <div className="ev-between">
        <button className="ev-btn outline" onClick={()=>{set({...garage,services:garage.services||[]});edit(true)}}>Edit garage</button>
        <button className="ev-link" onClick={()=>state.run(()=>post(pm+"/garage/availability",{is_available:!garage.is_available},"PATCH"),"Availability updated.")}>{garage.is_available?"Pause bookings":"Resume bookings"}</button>
      </div>
      <button className="ev-btn primary" onClick={()=>router.navigate("/pricing")}>Manage coverage & rates</button>
    </article>:state.data.length>0?<form className="ev-fields ev-panel" onSubmit={e=>{
      e.preventDefault();
      state.run(async()=>{
        await post(pm+"/garage",{...form,latitude:form.latitude===""?null:form.latitude,longitude:form.longitude===""?null:form.longitude},editing?"PUT":"POST");
        edit(false);
      },editing?"Garage updated.":"Garage registered. Set your coverage and rates to receive requests.");
    }}>
      <div className="ev-grid">
        <Field placeholder="Workshop or trading name" name="Garage name" form={form} set={set} k="garage_name" minLength={2} maxLength={120}/>
        <Field name="Phone" form={form} set={set} k="phone" type="tel" minLength={7} maxLength={20}/>
        <Field name="Street address" form={form} set={set} k="address" minLength={5} maxLength={250}/>
        <Field name="City or area" form={form} set={set} k="location" minLength={2} maxLength={100}/>
      </div>
      <Field name="Description (optional)" form={form} set={set} k="description" maxLength={1000} required={false}/>
      <strong>Services offered</strong>
      <div className="ev-grid">
        {ISSUE_CATEGORIES.map(({value,label})=><label key={value} className="ev-check">
          <input type="checkbox" checked={form.services.includes(value)} onChange={e=>set({...form,services:e.target.checked?[...form.services,value]:form.services.filter(x=>x!==value)})}/>{label}
        </label>)}
      </div>
      <Coordinates form={form} set={set} optional/>
      <button className="ev-btn primary" disabled={!form.services.length}>{editing?"Save changes":"Register garage"}</button>
      {editing&&<button className="ev-link" type="button" onClick={()=>edit(false)}>Cancel</button>}
    </form>:null}
  </Page>;
}

export function StationList(){
  const params=useLocalSearchParams();
  const state=useData(["/stations/mine"]);
  const [stations=[]]=state.data;
  const [form,set]=useState(params.new==="1"?{}:null);
  const [search,find]=useState("");
  const [filter,choose]=useState(params.status||"all");
  const visible=stations.filter(s=>(filter==="all"||filter===s.status)&&[s.name,s.city,s.address,...s.connector_types].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b)=>Number(b.id===Number(params.site))-Number(a.id===Number(params.site)));
  function save(payload){
    state.run(async()=>{
      if(form.id)await post("/stations/"+form.id,payload,"PATCH");
      else await post("/stations",payload);
      set(null);find("");choose("all");
    },"Station saved.");
  }
  return <Page title="Charging stations" summary="Manage the stations owners can find and update availability." state={state}>
    {!form&&<div className="ev-between">
      <input type="search" style={{flex:"1 1 200px"}} value={search} aria-label="Search stations" onChange={e=>find(e.target.value)} placeholder="Station, city or plug"/>
      <select style={{width:"auto"}} value={filter} onChange={e=>choose(e.target.value)} aria-label="Station status">
        {["all","available","busy","maintenance","closed"].map(x=><option key={x} value={x}>{x==="all"?"All statuses":label(x)}</option>)}
      </select>
      <button className="ev-btn primary" onClick={()=>set({})}><Icon name="plus"/>Add station</button>
    </div>}
    {form&&<StationForm station={form} networks={[...new Set(stations.map(s=>s.swap_network).filter(Boolean))]}
      busy={state.busy} cancel={()=>set(null)} save={save}/>}
    {!form&&<StationClaims/>}
    {!form&&!stations.length&&!state.error&&<Empty icon="charge" title="No stations yet" detail="Add your first charging station to the directory."/>}
    {!form&&!!stations.length&&!visible.length&&<Empty icon="charge" title="No matches" detail="Change the status or search term."/>}
    <div className="ev-grid">{!form&&visible.map(s=><section className={"ev-stack ev-panel "+(Number(params.site)===s.id?"ev-highlight":"")} key={s.id}>
      <div className="ev-between"><h2>{s.name}</h2><button className="ev-link" onClick={()=>set(s)}>Edit</button></div>
      <p>{s.address}, {s.city}</p><small>{s.operating_hours} · {[...s.connector_types,s.swap_network].filter(Boolean).join(" / ")}</small>
      <label>Availability<select value={s.status} onChange={e=>state.run(()=>post("/stations/"+s.id,{status:e.target.value},"PATCH"),"Availability updated.")}>
        {s.status==="unknown"&&<option value="unknown" disabled>Set availability</option>}
        {["available","busy","maintenance","closed"].map(x=><option key={x} value={x}>{label(x)}</option>)}
      </select></label>
    </section>)}</div>
  </Page>;
}

export function Tracking() {
  const {kind,job,request}=useLocalSearchParams();
  const valid=["roadside","mechanic","partner"].includes(kind)&&/^[1-9]\d*$/.test(String(job));
  const router=useRouter();
  const back=(kind==="roadside"?"/partner-matching":"/request-mechanic")+
    (/^[1-9]\d*$/.test(String(request))?"?request="+request:"");
  return <Shell><div className="ev-container ev-stack">
    <div className="ev-between"><h1>Journey tracking</h1><button className="ev-link" onClick={()=>router.navigate(back)}>View requests</button></div>
    {valid?<Journey key={kind+job} kind={kind} job={job}/>:<Empty icon="pin" title="Select a journey" detail="Open an assigned request and choose Open journey to see the latest provider position."/>}
  </div></Shell>;
}
function Journey({kind,job}) {
  const state=useData(["/tracking/sessions/by-job/"+kind+"/"+job],kind,true);
  const [journey]=state.data;
  return <Page title={"Job #"+job} summary="Positions update when the assigned provider shares their location." state={state}>
    {journey&&<section className="ev-panel ev-stack">
      <div className="ev-between"><Status value={journey.status}/><Eta session={journey}/></div>
      <GeoMap large label="Provider and destination" pins={[
        {latitude:journey.destination_lat,longitude:journey.destination_lng,name:"Destination",badge:"D"},
        {latitude:journey.current_lat,longitude:journey.current_lng,name:"Provider",badge:"P",kind:"provider"}
      ]}/>
      <p>{["arrived","completed","cancelled"].includes(journey.status)?"Location sharing ended.":journey.last_update_at?"Last position shared "+new Date(journey.last_update_at).toLocaleString():"Waiting for the provider to share their first position."}</p>
    </section>}
  </Page>;
}
