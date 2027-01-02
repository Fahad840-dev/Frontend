import {CityInput,phoneProps} from "./FormFields";
import {PhotoCrop,ProfilePhoto,SupportingDocument,readDocument,type Crop} from "./ApplicationMedia";
import {useEffect,useState,type FormEvent} from "react";
import {apiRequest,type ServerProfile} from "@/lib/api";
import {ROLE_META,type RoleKey} from "@/lib/roles";
import {Dialog} from "./Controls";
import {LocationPicker,validPoint,type Point} from "./Geo";

type Fields={training?:string;specialty?:string;tools?:string;evidence?:string;full_name?:string;phone?:string;city?:string;address?:string;business?:string;
  experience?:number;details?:string;photo?:string;credential?:string;latitude?:number;longitude?:number};
const labels:Record<string,string>={
  mechanic:"EV specialties and qualifications",partner:"Workshop equipment and EV services",
  roadside_partner:"Towing vehicle, capacity and services",station_operator:"Station, connectors and swapping network"
};

async function preview(file:File,limit:number){
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024)
    throw Error("Choose a JPG, PNG or WebP image under 8 MB.");
  const image=await createImageBitmap(file);
  try{
    const scale=Math.min(1,limit/Math.max(image.width,image.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.width*scale));
    canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",0.8);
  }finally{image.close()}
}

export function ProviderApplication({profile,role,close}:{profile:ServerProfile;role:RoleKey;close:(sent:boolean)=>void}){
  const [fields,set]=useState<Fields|null>(null);
  const [crop,adjust]=useState<Crop|null>(null);
  const bitmap=crop?.image;
  useEffect(()=>()=>bitmap?.close(),[bitmap]);
  const [step,go]=useState(0);
  const [busy,lock]=useState(false);
  const [error,fail]=useState("");
  const url="/auth/applications/"+role;
  useEffect(()=>{
    let active=true;
    apiRequest<Fields>(url).then(data=>{
      if(active)set({full_name:profile.full_name,phone:profile.phone||"",...data});
    }).catch(()=>fail("Could not load your application. Close and try again."));
    return ()=>{active=false};
  },[url,profile.full_name,profile.phone]);
  async function perform(action:()=>Promise<void>){
    if(busy)return;
    lock(true);fail("");
    try{await action()}catch(e){fail(e instanceof Error?e.message:"Please try again.")}
    finally{lock(false)}
  }
  const mechanic=role==="mechanic";
  // Adapted from the registration wizard in Frontend PR #1.
  const steps=["Identity and contact",mechanic?"Training and proof":"Business credentials",
    mechanic?"Skills and tools":"Services","Service area","Review application"];
  const hints=[
    "Enter your name and contact number, then attach a profile photo.",
    mechanic?"Choose how you learned EV repair, enter your experience and attach proof of training or a reference.":"Attach proof of business authorization.",
    mechanic?"Select the EVs you service and the tools you use. Describe your skills.":"Describe your services and equipment.",
    "Enter your city and address. Search for a place, use GPS or tap the map.",
    "Review your details and images. Submit when you are ready for an administrator to check them."
  ];
  const [reading,read]=useState(false);
  function listen(){
    if(reading){window.speechSynthesis.cancel();read(false);return}
    const message=new SpeechSynthesisUtterance(steps[step]+". "+hints[step]);
    message.onend=message.onerror=()=>read(false);
    read(true);
    window.speechSynthesis.speak(message);
  }
  const review=step===steps.length-1;
  useEffect(()=>{
    document.querySelector<HTMLElement>("dialog [data-step-title]")?.focus();
  },[step]);
  useEffect(()=>{
    if(reading)return ()=>{window.speechSynthesis?.cancel();read(false)};
  },[step,reading]);
  function move(form:HTMLFormElement,next:number){
    if(busy)return;
    const values=Object.fromEntries(new FormData(form));
    const canvas=form.querySelector<HTMLCanvasElement>("[data-profile-crop]");
    if(canvas)values.photo=canvas.toDataURL("image/jpeg",0.86);
    if(next>step){
      if(step===3&&!validPoint(point)){fail("Choose your service location on the map.");return}
      for(const el of Array.from(form.elements)){
        if((el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement)&&el.minLength>0&&el.value.trim().length<el.minLength){
          el.focus();fail("Please enter at least "+el.minLength+" characters.");return;
        }
      }
      if(step===0&&!/^\+?[0-9]{7,15}$/.test(String(values.phone).replace(/[ ()-]/g,""))){
        fail("Enter a contact number with 7 to 15 digits.");return;
      }
      if(step===0&&!values.photo&&!fields?.photo){fail("Add a profile photo.");return}
      if(step===1&&!fields?.credential){fail("Attach your supporting document.");return}
    }
    set(old=>({...old,...values}));
    fail("");go(next);
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!review)return move(event.currentTarget,step+1);
    void perform(async()=>{
      await apiRequest(url,{method:"PUT",body:JSON.stringify(fields)});
      close(true);
    });
  }
  const point=fields as Point;
  const pin=({latitude,longitude}:Point)=>set(old=>({...old,latitude,longitude}));
  function choice(key:"training"|"specialty"|"evidence"|"tools",title:string,options:string[]){
    return <label>{title}<select required name={key} defaultValue={fields?.[key]||""}>
      <option value="">Choose an option</option>
      {options.map(v=><option key={v}>{v}</option>)}
    </select></label>
  }
  function imageField(k:"photo"|"credential"){
    if(!fields)return null;
    const photo=k==="photo";
    const value=fields[k];
    return <div className="ev-stack">
      <label>{photo?"Profile photo":"Supporting document"}
        <small>{photo?"JPG, PNG or WebP up to 8 MB.":"PDF up to 2 MB and 20 pages, or JPG, PNG or WebP up to 8 MB."} Use sample files without sensitive details.</small>
        <input type="file" accept={(photo?"":".pdf,application/pdf,")+"image/png,image/jpeg,image/webp"} onChange={e=>{
          const file=e.target.files?.[0];
          e.target.value="";
          if(!file)return;
          void perform(async()=>{
            if(!photo){
              const credential=file.type==="application/pdf"||/\.pdf$/i.test(file.name)?await readDocument(file):await preview(file,1280);
              set(old=>({...old,credential}));return;
            }
            if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024)
              throw Error("Choose a JPG, PNG or WebP image up to 8 MB.");
            const image=await createImageBitmap(file);
            adjust({image,x:0,y:0,zoom:1.2});
          });
        }}/>
      </label>
      {photo&&!crop&&value&&<button className="ev-link" type="button" onClick={()=>perform(async()=>{
        const source=new Image();
        source.src=value;
        await source.decode();
        adjust({image:await createImageBitmap(source),zoom:1,x:0,y:0});
      })}>Adjust saved photo</button>}
      {photo&&crop?<PhotoCrop crop={crop} update={adjust}/>:value&&(photo?<ProfilePhoto value={value}/>:<SupportingDocument value={value}/>)}
    </div>
  }
  return <Dialog title={ROLE_META[role].label+" verification"} close={()=>{if(!busy)close(false)}}>
    {!fields&&!error&&<p>Loading application...</p>}
    {fields&&<form onSubmit={submit}>
      <fieldset className="ev-fields" disabled={busy}>
        <div>
          <div className="ev-between">
            <small>Step {step+1} of {steps.length}</small>
            {typeof window!=="undefined"&&window.speechSynthesis&&typeof SpeechSynthesisUtterance!=="undefined"&&
              <button type="button" className="ev-link" onClick={listen}>{reading?"Stop reading":"Read instructions aloud"}</button>}
          </div>
          <progress aria-label="Verification progress" style={{width:"100%",accentColor:"var(--green)"}} max={steps.length} value={step+1}/>
          <h3 data-step-title tabIndex={-1} aria-live="polite">{steps[step]}</h3>
        </div>
        <div className="ev-fields" key={step}>
        {step===0&&<>
          <label>Full name<input autoComplete="name" name="full_name" required minLength={2} maxLength={100} defaultValue={fields.full_name}/></label>
          <label>Contact number<input {...phoneProps} name="phone" required defaultValue={fields.phone}/></label>
          {role!=="mechanic"&&<label>Business name<input required minLength={2} maxLength={120} autoComplete="organization" name="business" defaultValue={fields.business}/></label>}
          {imageField("photo")}
        </>}
        {step===1&&<>
          {mechanic&&choice("training","How did you learn EV repair?",["Institute","With an ustad","Self-taught","Other"])}
          {role!=="station_operator"&&<label>Years of experience<input required type="number" inputMode="numeric" step={1} name="experience" min={0} max={80} defaultValue={fields.experience}/></label>}
          {mechanic&&choice("evidence","What proof can you provide?",["Training certificate","Ustad reference","Workshop reference","Other qualification"])}
          {imageField("credential")}
        </>}
        {step===2&&<>
          {mechanic&&choice("specialty","Which EVs do you service?",["Electric bike or scooter","Electric rickshaw","Electric car","Multiple EV types"])}
          {mechanic&&choice("tools","Available equipment",["Hand tools","Hand tools and diagnostics","No personal tools"])}
          <label>{labels[role]}<textarea rows={4} placeholder="Describe your services, training and equipment" required minLength={10} maxLength={800} name="details" defaultValue={fields.details}/></label>
        </>}
        {step===3&&<>
          <label>City<CityInput name="city" defaultValue={fields.city}/></label>
          <label>Service or business address<input autoComplete="address-line1" placeholder="Street, block and nearby landmark" name="address" required minLength={5} maxLength={250} defaultValue={fields.address}/></label>
          <LocationPicker value={point} onPick={pin}/>
        </>}
        {review&&<>
          <small>Check the details your administrator will see. Approval is required before going online.</small>
          {[[fields.full_name,fields.phone,fields.business],
            [fields.training,fields.experience!=null?fields.experience+" years of experience":"",fields.evidence],
            [fields.specialty,fields.tools,fields.details],
            [fields.address,fields.city,"Map pin selected"]].map((row,i)=>
            <div key={i} style={{overflowWrap:"anywhere"}}>
              <div className="ev-between"><strong>{steps[i]}</strong>
              <button className="ev-link" type="button" aria-label={"Edit "+steps[i]} onClick={()=>{fail("");go(i)}}>Edit</button></div>
              <p>{row.filter(Boolean).join(" / ")}</p>
              {i===0&&fields.photo&&<ProfilePhoto value={fields.photo}/>}
              {i===1&&fields.credential&&<SupportingDocument value={fields.credential}/>}
            </div>)}
        </>}
        </div>
        {error&&<p role="alert" className="ev-error">{error}</p>}
        <div className="ev-between">
          {step>0&&<button type="button" className="ev-link" onClick={e=>move(e.currentTarget.form!,step-1)}>Back</button>}
          <button className="ev-btn primary" type="submit">{busy?"Please wait...":review?"Submit for verification":"Continue"}</button>
        </div>
      </fieldset>
    </form>}
    {!fields&&error&&<p role="alert" className="ev-error">{error}</p>}
  </Dialog>;
}
