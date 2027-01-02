import React,{useState,useRef} from "react";
import {LocationPicker,validPoint} from "./Geo";
import {CityInput,Suggestions,models,phoneProps} from "./FormFields";

const evTypes=["Car","Motorcycle","Scooter","Rickshaw","Bus","Truck"];
const plugs=["CCS2","Type 2","GB/T DC","GB/T AC","CHAdeMO","CCS1","Type 1","NACS","Standard socket"];
const amenities=["Parking","Restrooms","Wi-Fi","Waiting area","Cafe","Shop","Wheelchair access","Security","Covered bays"];
const steps=["Station details","Services and compatibility","Location and access"];
const split=value=>(value||"").split(",").map(v=>v.trim()).filter(Boolean);

function Choices({title,options,selected,change,custom}){
  return <fieldset className="ev-options">
    <legend>{title}</legend>
    <div className="ev-row">{options.map(v=>
      <label className="ev-check" key={v}>
        <input type="checkbox" checked={selected.includes(v)} onChange={e=>change(e.target.checked?[...selected,v]:selected.filter(x=>x!==v))}/>{v}
      </label>)}</div>
    {custom&&<label>{custom}
      <input maxLength={400} defaultValue={selected.filter(v=>!options.includes(v)).join(", ")} placeholder="Separate entries with commas"
        onChange={e=>change([...new Set([...selected.filter(v=>options.includes(v)),...split(e.target.value)])])}/>
    </label>}
  </fieldset>
}

function initial(station){
  const hours=station.operating_hours||"";
  const daily=/^Daily (\d{2}:\d{2}) - (\d{2}:\d{2})(?: \(overnight\))?$/.exec(hours);
  return {...station,ev_types:station.ev_types||[],connector_types:station.connector_types||[],
    service:station.swap_network?(station.connector_types?.length?"both":"swap"):"charge",
    hoursMode:daily?"daily":hours&&hours!=="24/7"?"custom":hours?"always":"",
    start:daily?.[1]||"",end:daily?.[2]||"",customHours:daily||hours==="24/7"?"":hours,
    amenities:split(station.facilities),models:split(station.compatible_models)};
}

export function StationForm({station,networks,save,cancel,busy}){
  const [form,set]=useState(()=>initial(station));
  const [step,go]=useState(0);
  const [error,fail]=useState("");
  const top=useRef(null);
  const patch=changes=>{fail("");set(old=>({...old,...changes}))};
  const bind=k=>({name:k,value:form[k]??"",onChange:e=>patch({[k]:e.target.value})});
  const charging=form.service!=="swap",swapping=form.service!=="charge";
  const hours=form.hoursMode==="always"?"24/7":form.hoursMode==="daily"?
    "Daily "+form.start+" - "+form.end+(form.end<form.start?" (overnight)":""):form.customHours.trim();
  function move(n){
    fail("");go(n);top.current?.scrollIntoView({block:"start"});
  }
  function submit(e){
    e.preventDefault();
    if(busy)return;
    if(step===0){
      if(form.name.trim().length<2||form.city.trim().length<2||form.address.trim().length<5)return fail("Enter a station name, city and full street address.");
      if(form.hoursMode==="daily"&&form.start===form.end)return fail("Choose different times or select Open 24/7.");
      if(!hours)return fail("Enter your opening hours.");
      return move(1);
    }
    if(step===1){
      if(!form.ev_types.length)return fail("Choose at least one supported EV type.");
      if(charging&&!form.connector_types.length)return fail("Choose a connector or enter another type.");
      if(charging&&(form.connector_types.length>30||form.connector_types.some(x=>x.length>80)))return fail("Enter up to 30 connectors of 80 characters each.");
      if(swapping&&!form.swap_network?.trim())return fail("Enter the battery swapping network.");
      if(form.models.join(", ").length>400)return fail("Shorten the list of models to 400 characters.");
      return move(2);
    }
    if(!validPoint(form))return fail("Choose a location for this station.");
    if(form.amenities.join(", ").length>400)return fail("Shorten the facilities list to 400 characters.");
    const {name,city,address,latitude,longitude,ev_types}=form;
    save({name:name.trim(),city:city.trim(),address:address.trim(),latitude,longitude,ev_types,
      operating_hours:hours,connector_types:charging?form.connector_types:[],
      swap_network:swapping?form.swap_network.trim():"",contact_phone:form.contact_phone?.trim()||"",
      facilities:form.amenities.join(", "),compatible_models:form.models.join(", "),notes:form.notes?.trim()||""});
  }
  return <form className="ev-panel ev-fields" ref={top} onSubmit={submit}>
    <div className="ev-between"><h2>{station.id?"Edit station":"New station"}</h2><button type="button" disabled={busy} className="ev-link" onClick={cancel}>Cancel</button></div>
    <div aria-live="polite"><small>Step {step+1} of 3</small><h3>{steps[step]}</h3>
      <progress style={{width:"100%",accentColor:"var(--green)"}} value={step+1} max={3} aria-label="Station progress"/></div>
    <fieldset className="ev-fields" disabled={busy} key={step}>
    {step===0&&<>
      <div className="ev-grid">
        <label>Station name<input required minLength={2} maxLength={120} placeholder="e.g. Gulberg EV Hub" {...bind("name")}/></label>
        <label>City<CityInput {...bind("city")}/></label>
        <label>Street address<input required autoComplete="address-line1" minLength={5} maxLength={250} placeholder="Street, block and landmark" {...bind("address")}/></label>
        <label>Contact phone (optional)<input {...phoneProps} {...bind("contact_phone")}/></label>
        <label>Opening hours<select required {...bind("hoursMode")}>
          <option value="">Choose a schedule</option><option value="always">Open 24/7</option>
          <option value="daily">Same hours every day</option><option value="custom">Different hours by day</option>
        </select></label>
      </div>
      {form.hoursMode==="daily"&&<><div className="ev-grid">
        <label>Opens at<input required type="time" {...bind("start")}/></label>
        <label>Closes at<input required type="time" {...bind("end")}/></label>
      </div>{form.start&&form.end&&form.end<form.start&&<small>Closing time is the next day.</small>}</>}
      {form.hoursMode==="custom"&&<label>Weekly schedule<textarea required maxLength={500} rows={3} placeholder="Mon to Sat 08:00 to 20:00, Sun closed" {...bind("customHours")}/></label>}
    </>}
    {step===1&&<>
      <label>Station service<select {...bind("service")}><option value="charge">Charging only</option>
        <option value="swap">Battery swapping only</option><option value="both">Charging and swapping</option></select></label>
      <Choices title="Supported EV types" options={evTypes} selected={form.ev_types} change={ev_types=>patch({ev_types})}/>
      {charging&&<Choices title="Charging connectors" options={plugs} selected={form.connector_types} custom="Other connectors (optional)" change={connector_types=>patch({connector_types})}/>}
      {swapping&&<label>Battery swapping network<Suggestions options={networks} required maxLength={100} placeholder="Select or enter the network name" {...bind("swap_network")}/></label>}
      <Choices title="Compatible models (optional)" options={models} selected={form.models} custom="Other models (optional)" change={models=>patch({models})}/>
    </>}
    {step===2&&<>
      <strong>{form.name} / {form.city}</strong><small>{form.address} / {hours}</small>
      <LocationPicker value={form} onPick={({latitude,longitude})=>patch({latitude,longitude})}/>
      <Choices title="Facilities (optional)" options={amenities} selected={form.amenities} custom="Other facilities (optional)" change={amenities=>patch({amenities})}/>
      <label>Access notes (optional)<textarea rows={3} maxLength={500} placeholder="Entrance, parking fees or security instructions" {...bind("notes")}/></label>
    </>}
    {error&&<div role="alert" className="ev-error">{error}</div>}
    <div className="ev-between">
      {step>0&&<button className="ev-btn outline" type="button" onClick={()=>move(step-1)}>Back</button>}
      <button className="ev-btn primary">{step<2?"Continue":busy?"Saving...":"Save station"}</button>
    </div>
    </fieldset>
  </form>
}
