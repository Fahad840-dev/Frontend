import {CityInput,Suggestions,models} from "./web/FormFields";
import {useState,useEffect,useCallback,useRef,type FormEvent} from "react";
import {useRouter,usePathname,useLocalSearchParams,useFocusEffect,type Href} from "expo-router";
import {apiRequest,VEHICLE_ASSETS, type ApiVehicle, type ImageKey, type ServiceIssue, type EmergencyRequest} from "@/lib/api";
import {Icon, Landscape, VehicleImage, type SymbolName} from "./web/Art";
import {Dialog,Empty,Refresh,Status} from "./web/Controls";
import {Shell} from "./web/Shell";
import {GeoMap,directions,km,locateGPS,validPoint,type Point} from "./web/Geo";

import {visibleRefresh} from "@/lib/visibleRefresh";

type Station = {verified?:boolean;ocm_id?:number;source_date?:string;id:number;name:string;address:string;city:string;connector_types:string[];status:string;operating_hours:string;latitude:number;longitude:number;notes?:string;compatible_models?:string;ev_types?:string[];swap_network?:string;facilities?:string;contact_phone?:string};
function ReportStation({station,close}:{station:Station;close:()=>void}){
  const [busy,lock]=useState(false);
  const [error,fail]=useState("");
  const [ticket,setTicket]=useState<number>();
  return <Dialog title={"Report · "+station.name} close={()=>{if(!busy)close()}}>
    {ticket?<div role="status">Report #{ticket} submitted for review.</div>:
      <form className="ev-fields" onSubmit={async e=>{
        e.preventDefault();
        if(busy)return;
        const values=new FormData(e.currentTarget);
        const details=String(values.get("description")).trim();
        if(details.length<5){fail("Please describe the issue in at least five characters.");return}
        const description=[values.get("issue"),details].filter(Boolean).join(" - ");
        lock(true);fail("");
        try{
          const result=await apiRequest<{id:number}>("/stations/"+station.id+"/reports",{method:"POST",body:JSON.stringify({description})});
          setTicket(result.id);
        }catch(err){fail(err instanceof Error?err.message:"Could not send report.")}
        finally{lock(false)}
      }}>
        <label>Issue type<select name="issue">
          <option value="">General report</option>
          {["Broken equipment","Unavailable station","Incorrect location","Incorrect hours","Compatibility problem","Access problem"].map(x=><option key={x}>{x}</option>)}
        </select></label>
        <label>What is wrong?<textarea rows={4} name="description" required minLength={5} maxLength={560} placeholder="Broken connector, incorrect hours or another issue"/></label>
        {error&&<small role="alert">{error}</small>}
        <button disabled={busy} className="ev-btn primary">Send report</button>
      </form>}
  </Dialog>;
}
function Stations(){
  const [report,setReport]=useState<Station|null>(null);
  const [vehicle,setVehicle]=useState("");
  const [connector,setConnector]=useState("");
  const [network,setNetwork]=useState("");
  const [source,setSource]=useState("");
  const [service,setService]=useState("");
  const [near,setNear]=useState<Point|null>(null);
  const [gpsError,setGpsError]=useState("");
  const [locating,wait]=useState(false);
  const [available,onlyAvailable]=useState(false);
  const [selected,setSelected]=useState<number|null>(null);
  const [city,setCity]=useState("");
  const [followGPS,follow]=useState(false);
  const [revision,recenter]=useState(0);
  const gpsRequest=useRef(0);
  function select(id:number|null){
    gpsRequest.current++;
    wait(false);setSelected(id);follow(false);recenter(n=>n+1);
  }
  const mapRef=useRef<HTMLDivElement>(null);
  async function nearest(){
    setGpsError("");
    const request=++gpsRequest.current;
    wait(true);
    try{
      const point=await locateGPS(false);
      if(request!==gpsRequest.current)return;
      setNear(point);setCity("");setSearch("");setSelected(null);follow(true);recenter(n=>n+1);
    }catch{if(request===gpsRequest.current)setGpsError("Could not locate you. Enable GPS or search by city.")}
    finally{if(request===gpsRequest.current)wait(false)}
  }
  const [data,setData]=useState<Station[]>([]);
  const [error,setError]=useState("");
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  async function load(){
    try{setData(await apiRequest<Station[]>("/stations"));setError("")}
    catch{setError("Could not load stations. Please refresh.")}
    finally{setLoading(false)}
  }
  useFocusEffect(useCallback(()=>visibleRefresh(load,30000),[]));
  const rows=data.filter(s=>(!city||s.city===city)&&(!source||(source==="public"?s.verified===false:s.verified!==false))&&(!available||s.status==="available")&&
    (!vehicle||s.ev_types?.includes(vehicle))&&(!connector||s.connector_types.includes(connector))&&
    (!network||s.swap_network===network)&&(!service||(service==="swap"?s.swap_network:s.connector_types.length||s.ocm_id))&&
    [s.name,s.address,s.city,s.compatible_models,s.swap_network,s.facilities,...s.connector_types].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const filter=(name:string,value:string,change:(v:string)=>void,options:string[])=>
    <select style={{flex:"1 1 140px"}} aria-label={name} value={value} onChange={e=>{select(null);change(e.target.value)}}>
      <option value="">{name}</option>
      {[...new Set(options.filter(Boolean))].sort().map(v=><option key={v}>{v}</option>)}
    </select>;
  const distance=(s:Station)=>near&&validPoint(s)?km(near,s):Infinity;
  rows.sort((a,b)=>Number(a.verified===false)-Number(b.verified===false)||(near?distance(a)-distance(b):0));
  const closest=rows.reduce((best,s)=>Math.min(best,distance(s)),Infinity);
  const gpsZoom=!Number.isFinite(closest)?13:Math.max(6,Math.min(15,Math.floor(Math.log2(15000/Math.max(closest,0.1)))));
  const current=rows.find(s=>s.id===selected);
  const pins=rows.map((s,i)=>({latitude:s.latitude,longitude:s.longitude,id:s.id,name:s.name+" · "+s.status,
    kind:s.id===selected?"selected":s.verified===false?"public":s.status==="available"?"available":"unavailable",badge:(s.swap_network?s.connector_types.length?"B":"S":"C")+(i+1)}));
  return <div className="ev-container ev-stack">
    <div className="ev-between"><h1>Charging stations</h1><Refresh load={load}/></div>
    <div className="ev-between">
      <input style={{flex:"1 1 250px"}} type="search" aria-label="Search charging stations" placeholder="Search by city, station or connector" value={search} onChange={e=>{select(null);setCity("");setSearch(e.target.value)}}/>
      <label className="ev-check"><input type="checkbox" checked={available} disabled={source==="public"} onChange={e=>{select(null);onlyAvailable(e.target.checked)}}/>Available only</label>
      <button className="ev-btn outline" disabled={locating} onClick={nearest}><Icon name="gps"/>{locating?"Locating...":"Use my location"}</button>
      {near&&<button className="ev-link" onClick={()=>{select(null);setNear(null);setGpsError("")}}>Clear location</button>}
    </div>
    <div className="ev-row">
      {filter("All cities",city,v=>{setCity(v);setSearch("")},data.map(s=>s.city))}
      <select aria-label="Verification" style={{flex:"1 1 160px"}} value={source} onChange={e=>{setSource(e.target.value);select(null);if(e.target.value==="public")onlyAvailable(false)}}>
        <option value="">All stations</option><option value="verified">Verified only</option><option value="public">Unverified only</option>
      </select>
      <select aria-label="Station service" style={{flex:"1 1 130px"}} value={service} onChange={e=>{setService(e.target.value);select(null)}}>
        <option value="">All services</option><option value="charge">Charging</option><option value="swap">Swapping</option>
      </select>
      {filter("All EV types",vehicle,setVehicle,data.flatMap(s=>s.ev_types??[]))}
      {filter("All connectors",connector,setConnector,data.flatMap(s=>s.connector_types))}
      {filter("All swap networks",network,setNetwork,data.map(s=>s.swap_network??""))}
      <button className="ev-link" onClick={()=>{select(null);setCity("");setNear(null);setGpsError("");setService("");setSource("");setNetwork("");setVehicle("");setConnector("");setSearch("");onlyAvailable(false)}}>Reset filters</button>
    </div>
    {!loading&&<small>Verified first{near?", nearest within each group":""}. {rows.length} stations / {rows.filter(s=>s.verified===false).length} unverified. Orange markers are public listings. Availability and compatibility may vary.
      {" "}Data adapted from <a className="ev-link" href="https://openchargemap.org" target="_blank" rel="noreferrer">Open Charge Map contributors</a> (<a className="ev-link" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>).
    </small>}
    {report&&<ReportStation station={report} close={()=>setReport(null)}/>}
    {gpsError&&<small role="alert">{gpsError}</small>}
    {error?<div className="ev-error">{error}</div>:loading?<p>Loading stations…</p>:!rows.length?<Empty icon="charge" title="No stations found" detail={search?"Try another city or connector.":"Registered charging stations will appear here."}/>:null}
    {(!!rows.length||!!near)&&<div ref={mapRef} style={{scrollMarginTop:90}}>
      <GeoMap large label={"C · Charging   S · Swapping   B · Both   Green · Available   Grey · Other status"+(near?"    Y · You · Straight-line distances":"")}
        pins={near?[...pins,{...near,name:"Your location",kind:"provider",badge:"Y",excludeFromFit:rows.length>0}]:pins}
        focus={current??(followGPS&&near?near:undefined)} focusKey={revision} focusZoom={current?16:gpsZoom} select={select}/>
      {followGPS&&<button className="ev-link" onClick={()=>select(null)}>Show all stations</button>}
      {current&&<div className="ev-panel ev-between">
        <div><strong>{current.name} / {current.verified===false?"Unverified":"Verified"}</strong><small>{current.address}, {current.city} · {current.connector_types.join(" / ")} · {current.status}</small></div>
        <a className="ev-link" href={directions(current.latitude,current.longitude)} target="_blank" rel="noreferrer">Get directions ↗</a>
        <button className="ev-link" onClick={()=>select(null)}>Show all</button>
      </div>}
    </div>}
    <div className="ev-grid">{rows.map((s,i)=><section className="ev-panel ev-stack" key={s.id}>
      <div className="ev-between"><h3>{i+1}. {s.name}</h3><Status value={s.status==="unknown"?"availability_unknown":s.status}/></div>
      <div className="ev-between">
        {s.verified===false?<strong style={{color:"#994709"}}>Unverified / Public listing</strong>:<strong style={{color:"var(--green)"}}>Verified station operator</strong>}
        {s.ocm_id&&<a className="ev-link" target="_blank" rel="noreferrer" href={"https://openchargemap.org/site/poi/details/"+s.ocm_id}>Open Charge Map #{s.ocm_id}</a>}
      </div>
      {s.verified===false&&<small>Confirm access and compatibility before travelling. {s.source_date&&"Source update "+s.source_date}</small>}<p>{s.address}, {s.city}</p><strong>{!s.connector_types.length&&s.verified===false?"Connector unknown":s.connector_types.join(" · ")}</strong>
      {s.swap_network&&<strong>Battery swaps · {s.swap_network}</strong>}
      {!!s.ev_types?.length&&<small>EV types · {s.ev_types.join(", ")}</small>}
      {s.facilities&&<small>Facilities · {s.facilities}</small>}
      <div className="ev-between">
        {s.contact_phone&&<a className="ev-link" href={"tel:"+s.contact_phone.replace(/[^0-9+]/g,"")}>{s.contact_phone}</a>}
        <button className="ev-link" onClick={()=>setReport(s)}>Report a problem</button>
      </div>
      {s.compatible_models&&<small>Compatible models · {s.compatible_models}</small>}
      {s.notes&&<p>{s.notes}</p>}
      {validPoint(s)&&<div className="ev-between"><button className="ev-link" onClick={()=>{select(s.id);mapRef.current?.scrollIntoView({block:"start"})}}>Show on map</button>
        {near&&<small>{distance(s).toFixed(1)} km away</small>}</div>}
      <div className="ev-between"><small>{s.operating_hours}</small>{validPoint(s)&&<a className="ev-link" href={directions(s.latitude,s.longitude)} target="_blank" rel="noreferrer">Get directions ↗</a>}</div>
    </section>)}</div>
  </div>;
}

function NewVehicle({close,saved,vehicle}:{vehicle?:ApiVehicle;close:()=>void;saved:(vehicle:ApiVehicle)=>void}){
  const [model,setModel]=useState<ImageKey>(vehicle?.image_key??"byd-atto-3");
  const [type,setType]=useState<"car"|"scooter">(vehicle?.vehicle_type??"car");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const nameFor=(k:ImageKey)=>VEHICLE_ASSETS[k].label.split(" (")[0];
  const [name,setName]=useState(vehicle?.model_name??"");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    if(name.trim().length<2||String(values.location).trim().length<2){setError("Enter a vehicle name and city.");return}
    setBusy(true);
    try{
      const v=await apiRequest<ApiVehicle>(vehicle?"/vehicles/"+vehicle.id:"/vehicles",{method:vehicle?"PUT":"POST",body:JSON.stringify({
        ...values,plate_number:String(values.plate_number||"").trim().toUpperCase(),model_name:name.trim(),year:values.year||null,image_key:model,vehicle_type:type,
        battery_soh:values.battery_soh?Number(values.battery_soh):null,range_km:values.range_km?Number(values.range_km):null,color_hex:VEHICLE_ASSETS[model].color
      })});
      saved(v);
    }catch(e){setError(e instanceof Error?e.message:"Could not add your EV.")}
    finally{setBusy(false)}
  }
  return <Dialog title={vehicle?"Edit vehicle":"Add a vehicle"} close={()=>{if(!busy)close()}}>
    <form onSubmit={submit} className="ev-fields">
      <div className="ev-vehicle-preview"><VehicleImage model={model}/></div>
      <label>Vehicle type<select value={type} onChange={e=>{
        const next=e.target.value as "car"|"scooter";
        setType(next);
        const first=(Object.keys(VEHICLE_ASSETS) as ImageKey[]).find(k=>VEHICLE_ASSETS[k].type===next);
        if(first)setModel(first);
      }}><option value="car">Car, van or truck</option><option value="scooter">Motorcycle, scooter or rickshaw</option></select></label>
      <label>Illustration style<select value={model} onChange={e=>setModel(e.target.value as ImageKey)}>{(Object.keys(VEHICLE_ASSETS) as ImageKey[]).filter(k=>VEHICLE_ASSETS[k].type===type).map(k=><option key={k} value={k}>{VEHICLE_ASSETS[k].label}</option>)}</select></label>
      <div className="ev-grid">
        <label>Make and model<Suggestions options={models} minLength={2} required value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></label>
        <label>Model year (optional)<select name="year" defaultValue={vehicle?.year??""}><option value="">Choose year</option>
          {Array.from({length:26},(_,i)=>2035-i).filter(y=>y<=new Date().getFullYear()+1||y===vehicle?.year).map(y=><option key={y}>{y}</option>)}</select></label>
        <label>Registration plate (optional)<input autoCapitalize="characters" placeholder="e.g. LEA 1234" name="plate_number" defaultValue={vehicle?.plate_number??""} maxLength={32}/></label>
        <label>City or area<CityInput name="location" defaultValue={vehicle?.location??""} placeholder="e.g. Lahore" required maxLength={100}/></label>
        <label>Battery health (%) <small>Optional</small><input type="number" inputMode="numeric" step={1} min={1} max={100} name="battery_soh" defaultValue={vehicle?.battery_soh??""} placeholder="1–100"/></label>
        <label>Estimated range (km) <small>Optional</small><input type="number" inputMode="numeric" step={1} min={1} max={2000} name="range_km" defaultValue={vehicle?.range_km??""} placeholder="e.g. 250"/></label>
      </div>
      <small>Enter any make and model, including one not listed in suggestions. The illustration is only a visual stand-in and does not change your vehicle details.</small>
      {error&&<div className="ev-error" role="alert">{error}</div>}
      <button className="ev-btn primary" disabled={busy}>{busy?"Saving…":"Save vehicle"}</button>
    </form>
  </Dialog>;
}

const actions:{path:string;icon:SymbolName;title:string;ur:string;detail:string}[]=[
  {path:"/request-mechanic",icon:"wrench",title:"Book a service",ur:"سروس بک کریں",detail:"Schedule ahead or compare flexible offers."},
  {path:"/partner-matching",icon:"road",title:"Roadside help",ur:"ہنگامی مدد",detail:"Request immediate help at your location."},
  {path:"/stations",icon:"charge",title:"Find a charger",ur:"چارجر تلاش کریں",detail:"Browse stations and get directions."}
];

import {OfferClock} from "./web/OfferClock";

function useLiveOffers(enabled:boolean){
  const [offers,setOffers]=useState<{issue_id:number;status:string;expires_at:string}[]>([]);
  useFocusEffect(useCallback(()=>{
    if(!enabled)return;
    let active=true;
    const stop=visibleRefresh(async()=>{
      try{
        const rows=await apiRequest<typeof offers>("/partner-matching/offers");
        if(active)setOffers(rows);
      }catch{if(active)setOffers([])}
    },15000);
    return ()=>{active=false;stop()};
  },[enabled]));
  return offers;
}

function LiveOffers({issue,offers}:{issue:number;offers:ReturnType<typeof useLiveOffers>}){
  const matching=offers.filter(o=>o.issue_id===issue&&["pending","offered"].includes(o.status));
  const count=matching.filter(o=>o.status==="offered").length;
  const next=matching.sort((a,b)=>Date.parse(a.expires_at)-Date.parse(b.expires_at))[0];
  return next?<span className="ev-live"><strong>{count?count+" offers to review":"Waiting for providers"}</strong>
    <OfferClock expires={next.expires_at}/></span>:<small>Review provider offers</small>;
}

export default function DashboardScreen({user}:{user:{displayName:string}}){
  const router=useRouter();
  const {view}=useLocalSearchParams<{view?:string}>();
  const pathname=usePathname();
  const section=pathname==="/garage"||pathname==="/stations"?pathname:view==="garage"||view==="stations"?"/"+view:"/";
  const [urdu,lang]=useState(()=>localStorage.getItem("ev-language")==="ur");
  const [cars,setCars]=useState<ApiVehicle[]>([]);
  const [selected,choose]=useState<number|null>(null);
  const [issues,setIssues]=useState<ServiceIssue[]>([]);
  const [sos,setSos]=useState<EmergencyRequest[]>([]);
  const [due,setDue]=useState<number|null>(null);
  const [dialog,open]=useState<"add"|"edit"|"remove"|"details"|null>(null);
  const [error,setError]=useState("");
  const [loading,wait]=useState(true);
  const [busy,lock]=useState(false);
  const [filter,setFilter]=useState("All");
  const [removeError,setRemoveError]=useState("");
  const car=cars.find(v=>v.id===selected)??cars[0];
  const load=useCallback(async()=>{
    if(section==="/stations")return;
    try{
      const [garage,jobs,help]=await Promise.all([
        apiRequest<ApiVehicle[]>("/vehicles"),section==="/garage"?[]:apiRequest<ServiceIssue[]>("/issues"),section==="/garage"?[]:apiRequest<EmergencyRequest[]>("/emergency")
      ]);
      setCars(garage);setIssues(jobs);setSos(help);setError("");
    }catch(e){setError(e instanceof Error?e.message:"Could not load your garage.")}
    finally{wait(false)}
  },[section]);
  useFocusEffect(useCallback(()=>{
    if(section==="/stations")return;
    let active=true;
    if(section==="/")apiRequest<{days_left:number}[]>("/maintenance").then(rows=>{
      if(active)setDue(rows.filter(r=>r.days_left<=14).length);
    }).catch(()=>{if(active)setDue(null)});
    const stop=visibleRefresh(load,30000);
    return ()=>{active=false;stop()};
  },[load,section]));
  function go(path:string){
    router.navigate(path as Href);
  }
  async function remove(){
    lock(true);
    try{
      await apiRequest("/vehicles/"+car.id,{method:"DELETE"});
      setCars(old=>old.filter(c=>c.id!==car.id));choose(null);open(null);
    }catch(e){setRemoveError(e instanceof Error?e.message:"Could not remove this vehicle.")}
    finally{lock(false)}
  }
  const recent=[...issues,...sos].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  const offers=useLiveOffers(section==="/"&&issues.some(j=>j.status==="bidding"));
  const activeRequests=recent.filter(j=>!["resolved","cancelled"].includes(j.status));
  const activity=recent.filter(j=>{
    const closed=["resolved","cancelled"].includes(j.status);
    return filter==="All"||(filter==="Active"?!closed:closed);
  });
  const garage=section==="/garage";
  const greeting=urdu?"خوش آمدید":new Date().getHours()<12?"Good morning":new Date().getHours()<18?"Good afternoon":"Good evening";
  return <Shell section={section} select={go} urdu={urdu} toggleLanguage={()=>{localStorage.setItem("ev-language",urdu?"en":"ur");lang(!urdu)}}>
    {section==="/stations"?<Stations/>:<div className="ev-container ev-stack ev-overview">
      <div className="ev-between ev-heading">
        <div><h1>{garage?(urdu?"میرا گیراج":"My garage"):greeting+", "+user.displayName.trim().split(/\s+/)[0]}</h1>
        <p>{garage?"Manage your cars and electric scooters.":urdu?"اپنی گاڑی اور سروس کی درخواستیں دیکھیں۔":"Here’s what’s happening with your EV."}</p></div>
        {cars.length>0&&<button className="ev-btn outline" onClick={()=>open("add")}><Icon name="plus" size={18}/>Add vehicle</button>}
      </div>
      {error&&<div role="alert" className="ev-error ev-between">{error}<button className="ev-link" onClick={load}>Retry</button></div>}
      {!garage&&<section><div className="ev-between"><h2>{urdu?"فوری خدمات":"Quick actions"}</h2>
        </div>
          <div className="ev-actions">{actions.map(a=><button key={a.path} onClick={()=>go(a.path==="/stations"?a.path:a.path+"?create=1"+(car?"&vehicle="+car.id:""))}>
            <span className="ev-tile"><Icon name={a.icon} size={24}/></span>
            <span><strong>{urdu?a.ur:a.title}</strong><small>{a.detail}</small></span><Icon name="next" size={17}/>
          </button>)}</div>
        </section>}
      {loading?<div className="ev-skeleton" aria-label="Loading garage"/>:(!error||car)&&<section className="ev-hero">
        <Landscape model={car?.image_key} photo={car?.photo_data}/>
        <div className="ev-hero-text">
          <div className="ev-kicker"><Icon name="car" size={17}/>{car?(car.plate_number||"My vehicle"):"My garage"}</div>
          <h2>{car?.model_name??(urdu?"اپنی گاڑی شامل کریں":"Add your first EV")}</h2>
          {car?<><p className="ev-inline"><Icon name="pin" size={16}/>{car.location}{car.year?" · "+car.year:""}</p>
            <div className="ev-metrics">
              <div><strong>{car.battery_soh==null?"—":car.battery_soh+"%"}</strong><small>{urdu?"بیٹری کی صحت":"Battery health"}</small></div>
              <div><strong>{car.range_km==null?"—":<>{car.range_km} <span>km</span></>}</strong><small>{urdu?"متوقع رینج":"Est. range"}</small></div>
            </div>
            <button className="ev-link" onClick={()=>open("details")}>Vehicle details <Icon name="arrow" size={17}/></button>
          </>:<><p>Save your vehicle to track battery health and service history.</p>
            <button className="ev-btn primary" onClick={()=>open("add")}><Icon name="plus"/>Add vehicle</button></>}
        </div>
      </section>}
      {cars.length>0&&(garage||cars.length>1)&&<div className="ev-fleet">
        {cars.map(c=><button key={c.id} aria-pressed={car.id===c.id} onClick={()=>{choose(c.id);if(garage)open("details")}}>
          <span><VehicleImage model={c.image_key} photo={c.photo_data}/></span>{c.model_name}{c.plate_number?" · "+c.plate_number:""}
        </button>)}
      </div>}
      {!garage&&<>
        {!!activeRequests.length&&<section className="ev-panel ev-stack" aria-label="Active requests">
          <div className="ev-between"><h2>In progress</h2><span>{activeRequests.length} active</span></div>
          {activeRequests.slice(0,3).map(j=>{
            const road="emergency_type" in j;
            return <button className="ev-task" key={(road?"road":"service")+j.id}
              onClick={()=>go((road?"/partner-matching":"/request-mechanic")+"?request="+j.id)}>
              <Icon name={road?"road":"wrench"}/><span><strong>{road?j.emergency_type.replaceAll("_"," "):j.title}</strong>
              {j.status==="bidding"?<LiveOffers issue={j.id} offers={offers}/>:<small>{j.status==="assigned"||j.status==="dispatched"?"View provider and charges":"View request #"+j.id}</small>}</span>
              <Status value={j.status}/><Icon name="next" size={16}/>
            </button>;
          })}
        </section>}
        {!!due&&<section className="ev-panel ev-between">
          <div><h3>Maintenance due</h3><p>{due} {due===1?"task is":"tasks are"} overdue or due within 14 days.</p></div>
          <button className="ev-link" onClick={()=>go("/maintenance")}>Review schedule <Icon name="arrow" size={16}/></button>
        </section>}

        <section>
          <div className="ev-between"><h2>{urdu?"حالیہ درخواستیں":"Recent requests"}</h2>
            <div className="ev-tabs">{["All","Active","Closed"].map(t=><button key={t} aria-pressed={filter===t} onClick={()=>setFilter(t)}>{t}</button>)}</div>
          </div>
          {!loading&&!error&&<div className="ev-history">
            {!activity.length&&<Empty icon="list" title={filter==="All"?"No requests yet":"No "+filter.toLowerCase()+" requests"} detail="Service bookings and roadside updates will appear here."/>}
            {activity.slice(0,6).map(j=>{
              const road="emergency_type" in j;
              const path=road?"/partner-matching":"/request-mechanic";
              return <button key={path+j.id} onClick={()=>go(path+"?request="+j.id)}>
                <Icon name={road?"road":"wrench"}/><span><strong>{road?j.emergency_type.replaceAll("_"," "):j.title}</strong><small>{j.vehicle_name||"Request #"+j.id} · {new Date(j.created_at).toLocaleDateString("en-GB",{month:"short",day:"numeric"})}</small></span><Status value={j.status}/><Icon name="next" size={16}/>
              </button>;
            })}
          </div>}
        </section>
      </>}
    </div>}
    {(dialog==="add"||dialog==="edit")&&<NewVehicle vehicle={dialog==="edit"?car:undefined} close={()=>open(null)} saved={v=>{setCars(old=>old.some(x=>x.id===v.id)?old.map(x=>x.id===v.id?v:x):[...old,v]);choose(v.id);open(null)}}/>}
    {car&&dialog==="details"&&<Dialog title={car.model_name} close={()=>open(null)}>
      <div className="ev-vehicle-preview"><VehicleImage model={car.image_key} photo={car.photo_data}/></div>
      <p>{[car.year,car.plate_number,car.location].filter(Boolean).join(" · ")}</p>
      <div className="ev-between"><strong>Battery health</strong>{car.battery_soh==null?"Not added":car.battery_soh+"%"}</div>
      {car.battery_soh!=null&&<meter aria-label="Battery health" min="0" max="100" value={car.battery_soh}/>}
      <div className="ev-between"><strong>Estimated range</strong>{car.range_km==null?"Not added":car.range_km+" km"}</div>
      <small>Based on the readings you saved when adding this vehicle.</small>
      <button className="ev-btn outline" onClick={()=>open("edit")}>Edit vehicle & readings</button>
      <div className="ev-between"><button className="ev-link danger" onClick={()=>{setRemoveError("");open("remove")}}><Icon name="trash" size={16}/>Remove</button>
        <button className="ev-btn primary" onClick={()=>{open(null);go("/request-mechanic?vehicle="+car.id)}}>Book service</button></div>
    </Dialog>}
    {car&&dialog==="remove"&&<Dialog title="Remove vehicle?" close={()=>open(null)}>
      <p>This will permanently remove {car.model_name} from your garage.</p>
      {removeError&&<p className="ev-error">{removeError}</p>}
      <div className="ev-between"><button className="ev-btn outline" onClick={()=>open(null)}>Keep vehicle</button><button className="ev-btn danger" disabled={busy} onClick={remove}>Remove</button></div>
    </Dialog>}
  </Shell>;
}
