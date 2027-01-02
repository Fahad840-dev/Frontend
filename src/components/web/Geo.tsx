import {Component,useEffect,useRef,useState} from "react";

export type Point={latitude:number;longitude:number};
type Pin=Point & {name:string; kind?:string; id?:number; badge?:string; demand?:number; excludeFromFit?:boolean};
export const cities:Record<string,Point>={
  Lahore:{latitude:31.5204,longitude:74.3587},
  Karachi:{latitude:24.8607,longitude:67.0011},
  Islamabad:{latitude:33.6844,longitude:73.0479},
  Rawalpindi:{latitude:33.5651,longitude:73.0169},
  Faisalabad:{latitude:31.4504,longitude:73.135},
  Multan:{latitude:30.1575,longitude:71.5249},
  Peshawar:{latitude:34.0151,longitude:71.5249},
  Quetta:{latitude:30.1798,longitude:66.975},
};
export function validPoint(p:Point){
  return [p.latitude,p.longitude].every(n=>n!=null&&String(n).trim()!==""&&Number.isFinite(+n))
    && Math.abs(p.latitude)<=90 && Math.abs(p.longitude)<=180;
}
export function km(a:Point,b:Point){
  const rad=Math.PI/180;
  const h=Math.sin((a.latitude-b.latitude)*rad/2)**2+
    Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin((a.longitude-b.longitude)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function locateGPS(precise=true):Promise<Point & {accuracy_meters:number}>{
  return new Promise((resolve,reject)=>{
    if(!navigator.geolocation)return reject(Error("GPS needs HTTPS or localhost."));
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(precise&&(!Number.isFinite(coords.accuracy)||coords.accuracy>150)){
        reject(Error("GPS is too imprecise. Enable precise location or place the pin manually."));
        return;
      }
      resolve({latitude:coords.latitude,longitude:coords.longitude,accuracy_meters:coords.accuracy});
    },()=>reject(Error("Location unavailable. Check location permissions or choose a point manually.")),
    {timeout:12000,enableHighAccuracy:true});
  });
}
export function directions(lat:number,lng:number){
  return "https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination="+encodeURIComponent(lat+","+lng);
}

// Load the browser library once, only when a map is visible.
let loading:Promise<any>|undefined;
function leaflet(){
  if(loading)return loading;
  const base="/leaflet/leaflet.";
  const css=document.createElement("link");
  css.rel="stylesheet";css.href=base+"css";
  css.integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
  const js=document.createElement("script");
  js.src=base+"js";
  js.integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
  loading=Promise.all([css,js].map(el=>new Promise<void>((resolve,reject)=>{
    el.crossOrigin="anonymous";
    el.onload=()=>resolve();
    el.onerror=()=>reject(Error("Map library unavailable"));
    document.head.appendChild(el);
  }))).then(()=>(window as any).L).catch(error=>{
    css.remove();js.remove();loading=undefined;throw error;
  });
  return loading;
}
const pair=(p:Point)=>[+p.latitude,+p.longitude];
type Props={
  pins:Pin[];label:string;focus?:Point;focusZoom?:number;focusKey?:number;radius?:number;large?:boolean;
  pick?:(p:Point)=>void;select?:(id:number)=>void;
};
// A map failure must leave the surrounding forms and job controls available.
export class GeoMap extends Component<Props,{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(this.state.failed)return <div role="alert" className="ev-between">
      <small>Map unavailable. You can still use the rest of this page.</small>
      <button type="button" className="ev-link" onClick={()=>this.setState({failed:false})}>Retry map</button>
    </div>;
    return <MapView {...this.props}/>;
  }
}

function MapView({pins,label,focus,focusZoom,focusKey,radius,large,pick,select}:Props){
  const host=useRef<HTMLDivElement>(null);
  const [view,setView]=useState<any>(null);
  const [error,fail]=useState("");
  const [retry,reset]=useState(0);
  const [zoom,fit]=useState(0);
  const actions=useRef({pick,select});
  useEffect(()=>{actions.current={pick,select}},[pick,select]);
  const places=JSON.stringify(pins.filter(validPoint));
  const center=focus&&validPoint(focus)?JSON.stringify(pair(focus)):"";
  useEffect(()=>{
    const el=host.current!;
    let disposed=false,map:any,resize:ResizeObserver;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      observer.disconnect();
      leaflet().then(L=>{
        if(disposed)return;
        // Leaflet defers layer projection until the first view. A saved
        // coverage circle needs that projection before getBounds() can run.
        map=L.map(el,{scrollWheelZoom:false,zoomControl:true,minZoom:2,maxZoom:19,
          center:[30.4,69.5],zoom:5});
        const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
          maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        tiles.on("tileerror",()=>{if(!disposed)fail("Some streets could not load. Check your connection.")});
        map.on("click",({latlng}:any)=>actions.current.pick?.(point(latlng)));
        resize=new ResizeObserver(()=>{if(!disposed)map.invalidateSize({pan:false})});
        resize.observe(el);
        setView({L,map});
      }).catch(()=>{if(!disposed)fail("Map unavailable. You can still use the details below.")});
    });
    observer.observe(el);
    return ()=>{disposed=true;observer.disconnect();resize?.disconnect();map?.remove()};
  },[retry]);
  useEffect(()=>{
    if(!view)return;
    const {map,L}=view;
    const layers=L.layerGroup().addTo(map);
    const bounds=L.latLngBounds([]);
    const rows:Pin[]=JSON.parse(places);
    rows.forEach(p=>{
      const pos=pair(p);
      if(!p.excludeFromFit)bounds.extend(pos);
      if(p.demand){
        const intensity=Math.min(1,p.demand/Math.max(1,...rows.map(r=>r.demand||0)));
        const circle=L.circle(pos,{radius:5200,color:"#b45309",weight:1,
          fillColor:intensity>0.66?"#dc2626":intensity>0.33?"#f97316":"#fbbf24",
          fillOpacity:0.2+intensity*0.5}).addTo(layers);
        circle.bindTooltip(String(p.demand)+" requests");
        bounds.extend(circle.getBounds());
        return;
      }
      const tag=document.createElement("span");
      tag.textContent=p.badge||"•";
      const marker=L.marker(pos,{zIndexOffset:p.kind==="selected"?3000:p.kind==="provider"?2000:p.kind==="public"?0:1000,title:p.name,alt:p.name,draggable:!!actions.current.pick,
        icon:L.divIcon({className:"ev-geo-pin "+(p.kind||""),html:tag,iconSize:[32,32],iconAnchor:[16,16]})
      }).addTo(layers);
      const text=document.createElement("span");
      text.textContent=p.name;
      marker.bindTooltip(text,{direction:"top",offset:[0,-16]});
      marker.on("click",()=>{if(p.id!=null)actions.current.select?.(p.id)});
      marker.on("dragend",()=>actions.current.pick?.(point(marker.getLatLng())));
      if(radius&&radius>0&&radius<=500){
        const ring=L.circle(pos,{radius:radius*1000,color:"#047857",weight:2,fillOpacity:0.1,interactive:false}).addTo(layers);
        bounds.extend(ring.getBounds());
      }
    });
    map.stop();
    map.invalidateSize({pan:false,animate:false});
    if(center)map.setView(JSON.parse(center),focusZoom??(pick?Math.max(map.getZoom(),16):15),{animate:false});
    else if(bounds.isValid())map.fitBounds(bounds,{padding:[36,36],maxZoom:pick?Math.max(map.getZoom()||0,15):15,animate:false});
    else map.setView([30.4,69.5],5);
    return ()=>{layers.remove()};
  },[view,places,center,focusZoom,focusKey,radius,zoom,!!pick]);
  return <div className="ev-geo">
    <div ref={host} role="region" aria-label={label} className={"ev-map"+(large?" large":"")}/>
    {error&&<div className="ev-between" role="alert">{error}<button type="button" className="ev-link" onClick={()=>{fail("");setView(null);reset(n=>n+1)}}>Retry map</button></div>}
    {view&&<div className="ev-between"><small>{pick?"Tap the map or drag the pin.":label}</small>
      {pick?<button type="button" className="ev-link" onClick={()=>pick(point(view.map.getCenter()))}>Pin map center</button>:
      <button type="button" className="ev-link" onClick={()=>fit(n=>n+1)}>Recenter</button>}</div>}
  </div>;
}
function point({lat,lng}:{lat:number;lng:number}){
  return {latitude:+Math.max(-90,Math.min(90,lat)).toFixed(6),longitude:+(((lng%360)+540)%360-180).toFixed(6)};
}

type LocationPoint=Point & {accuracy_meters?:number};
type Result=Point & {name:string};
export function LocationPicker({value,onPick,optional=false,radius}:{
  value:LocationPoint;onPick:(point:LocationPoint)=>void;optional?:boolean;radius?:number;
}){
  const [query,change]=useState("");
  const [results,show]=useState<Result[]>([]);
  const [message,say]=useState("");
  const [busy,wait]=useState("");
  const [selection,mark]=useState("");
  const [revision,recenter]=useState(0);
  const active=useRef(0);
  const chosen=validPoint(value);
  useEffect(()=>()=>{active.current++},[]);
  function choose(p:LocationPoint,name:string){
    active.current++;wait("");show([]);say("");change("");mark(name);recenter(n=>n+1);
    onPick({latitude:p.latitude,longitude:p.longitude,accuracy_meters:p.accuracy_meters});
  }
  async function gps(){
    const id=++active.current;
    wait("gps");say("");
    try{
      const p=await locateGPS();
      if(id===active.current)choose(p,"Current location");
    }catch(e){if(id===active.current)say(e instanceof Error?e.message:"GPS unavailable.")}
    finally{if(id===active.current)wait("")}
  }
  async function search(){
    const q=query.trim();
    if(q.length<2||busy)return;
    const id=++active.current;
    const local=Object.entries(cities).filter(([name])=>name.toLowerCase().includes(q.toLowerCase()))
      .map(([name,p])=>({...p,name:name+", Pakistan"}));
    show(local);wait("places");say("");
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),8000);
    try{
      const params=new URLSearchParams({q,limit:"6",lang:"en",lat:"31.52",lon:"74.36"});
      const response=await fetch("https://photon.komoot.io/api/?"+params,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(id!==active.current)return;
      const found:Result[]=[...local];
      for(const feature of data.features){
        const p=feature.properties;
        const [longitude,latitude]=feature.geometry.coordinates;
        const name=[...new Set([p.name,p.street,p.district,p.city,p.state,p.country].filter(Boolean))].join(", ");
        if(name&&validPoint({latitude,longitude})&&!found.some(r=>r.name===name))found.push({latitude,longitude,name});
      }
      show(found);
      if(!found.length)say("No matches. Try adding a city, use GPS or tap the map.");
    }catch{
      if(id===active.current)say("Online search unavailable. Try a city, GPS or the map.");
    }finally{clearTimeout(timer);if(id===active.current)wait("")}
  }
  return <div className="ev-locate ev-stack">
    <div className="ev-between">
      <strong>Location{optional?" (optional)":""}</strong>
      <button type="button" className="ev-link" disabled={busy==="gps"} onClick={gps}>{busy==="gps"?"Locating...":"Use current location"}</button>
    </div>
    <div className="ev-row">
      <input type="search" style={{flex:"1 1 160px",minWidth:0}} aria-label="Search map" placeholder="Area, landmark or city" maxLength={150} value={query}
        onChange={e=>{active.current++;wait("");change(e.target.value);show([]);say("")}}
        onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();void search()}}}/>
      <button className="ev-btn outline" type="button" disabled={!!busy||query.trim().length<2} onClick={search}>{busy==="places"?"Searching...":"Search"}</button>
    </div>
    {message&&<small role="status">{message}</small>}
    {!!results.length&&<div className="ev-stack">{results.map(r=>
      <button type="button" className="ev-link" style={{textAlign:"left",whiteSpace:"normal"}} key={r.name} onClick={()=>choose(r,r.name)}>{r.name}</button>)}</div>}
    <small>Place search by Photon / OpenStreetMap. Search terms are sent when you press Search.</small>
    <GeoMap label="Choose a location" pick={p=>choose(p,"Map pin")} radius={radius}
      focusKey={revision} focus={chosen&&selection?value:undefined}
      pins={chosen?[{latitude:value.latitude,longitude:value.longitude,name:selection||"Selected location",badge:"+"}]:[]}/>
    <small role="status">{chosen?(selection||"Saved pin")+" selected. Check the pin before submitting.":"Select a result, use GPS or tap the map to place a pin."}</small>
  </div>
}
