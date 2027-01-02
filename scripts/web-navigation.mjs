// Exercise the production export in an isolated Chromium profile with local test responses.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {mkdtemp, readFile, rm, stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join, resolve, sep, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";

const dist=fileURLToPath(new URL("../dist/",import.meta.url));
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    const file=resolve(dist,"."+pathname);
    if(!file.startsWith(resolve(dist)+sep)&&file!==resolve(dist))throw Error();
    const exists=await stat(file).catch(()=>null);
    const target=exists?.isFile()?file:extname(file)?null:join(dist,"index.html");
    if(!target)throw Error();
    res.setHeader("Content-Type",({".js":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png"})[extname(target)]||"application/octet-stream");
    res.end(await readFile(target));
  }catch{res.writeHead(404).end();}
});
const profile=await mkdtemp(join(tmpdir(),"evcare-browser-"));
const browser=spawn(process.env.CHROME_BIN || (process.platform==="win32"?"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe":"chromium"),
  ["--headless","--disable-sync","--disable-background-networking","--no-first-run","--no-default-browser-check","--disable-gpu","--disable-extensions","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],
  {stdio:"ignore",windowsHide:true});
let browserError;
browser.on("error",e=>{browserError=e});
let socket;
async function waitFor(fn,label,ms=20000){
  const end=Date.now()+ms;
  do{if(browserError)throw browserError;const result=await fn();if(result)return result;await delay(100)}while(Date.now()<end);
  throw Error("Timed out waiting for "+label);
}

function mockServices(){
  const original=window.fetch.bind(window);
  window.testCalls=[];
  window.testDocumentId=performance.timeOrigin;
  window.fetch=async(input,init)=>{
    const url=new URL(typeof input==="string"?input:input.url||input,location.href);
    if(url.origin===location.origin)return original(input,init);
    const path=url.pathname;
    if(path.endsWith("/sign-out"))sessionStorage.setItem("signed-out","1");
    window.testCalls.push(path);
    const role=sessionStorage.getItem("test-role")||"ev_owner";
    const user={id:"test-user",name:"Test Driver",email:"driver@example.test",emailVerified:true};
    let data=[];
    if(path.endsWith("/get-session"))data=sessionStorage.getItem("signed-out")?null:{user,session:{token:"test-only",expiresAt:new Date(Date.now()+3600000).toISOString()}};
    else if(path==="/auth/sync")data={...user,id:1,full_name:user.name,role,is_verified:true,requested_staff_role:role==="pending"?"mechanic":undefined};
    else if(path==="/auth/roles"&&role==="pending")data={active:role,roles:[{role:"mechanic",status:"pending"}],applications:[{role:"mechanic",submitted:!!sessionStorage.sent}]};
    else if(path==="/auth/applications/mechanic"){
      if(init?.method==="PUT")sessionStorage.sent=init.body;
      data={};
    }
    else if(path==="/auth/admin/pending-staff")data=sessionStorage.sent&&!sessionStorage.decided?[{id:2,requested_staff_role:"mechanic",full_name:"Test Driver",is_verified:true,email:user.email,revision:1,city:"Lahore",created_at:new Date().toISOString()}]:[];
    else if(path==="/auth/admin/application/2/mechanic")data={application:JSON.parse(sessionStorage.sent),revision:1};
    else if(path==="/auth/admin/staff-approval"){sessionStorage.decided=init.body;data={status:"approved"}}
    else if(path==="/admin/control")data={primary:true,team:[{email:user.email,is_primary:true,user_id:1}],areas:[{latitude:31.5,longitude:74.3,jobs:5}]};
    else if(path==="/auth/roles/switch"){const selected=JSON.parse(init.body).role;sessionStorage.setItem("test-role",selected);data={active:selected};}
    else if(path==="/auth/roles")data={active:role,roles:["ev_owner","mechanic"].map(role=>({role,status:"approved"}))};
    else if(path==="/notifications/unread")data={count:1};
    else if(path==="/stations/claims/list")data=sessionStorage.claim&&!sessionStorage.reviewed?[JSON.parse(sessionStorage.claim)]:[];
    else if(path==="/stations/3/claims"){sessionStorage.claim=JSON.stringify({id:1,station_id:3,name:"Public plug",city:"Lahore",status:"pending",ocm_id:123,evidence:JSON.parse(init.body).evidence});data={id:1}}
    else if(path==="/stations/claims/1"){sessionStorage.reviewed=JSON.parse(init.body).decision;data={}}
    else if(path==="/stations/mine")data=sessionStorage.site?[JSON.parse(sessionStorage.site)]:[];
    else if(path==="/stations"&&init?.method==="POST"||path==="/stations/9"&&init?.method==="PATCH"){
      sessionStorage.site=JSON.stringify({id:9,status:"available",...JSON.parse(init.body)});
      data={station_id:9};
    }
    else if(path==="/stations")data=[
      {id:3,name:"Public plug",city:"Lahore",verified:false,ocm_id:123,connector_types:[],latitude:31.52,longitude:74.33,status:"unknown"},
      {id:1,name:"Swap hub",swap_network:"Network A",ev_types:["Scooter"],connector_types:[],latitude:31.51,longitude:74.3,status:"available"},
      {id:2,name:"Charge hub",ev_types:["Car"],connector_types:["CCS"],latitude:31.52,longitude:74.3,status:"busy"}
    ];
    else if(path==="/stations/1/reports")data={id:23};
    else if(path==="/stations/reports")data=[{id:23,name:"Swap hub",status:"open",events:[{id:1,actor_id:2,action:"open",note:"Broken port",created_at:new Date().toISOString()}]}];
    else if(path==="/roadside/requests")data=[{id:12,status:"dispatched",journey:"en_route",emergency_type:"breakdown"}];
    else if(path==="/tracking/sessions/by-job/roadside/12")data={id:12,status:"en_route",destination_lat:31.5,destination_lng:74.3};
    else if(path==="/tracking/sessions/12/location")data={status:"en_route"};
    else if(path==="/notifications")data=[{id:1,title:"New offer",body:"A mechanic responded.",data:{target_role:"ev_owner",issue_id:11},created_at:new Date().toISOString()}];
    else if(path==="/issues")data=[{id:11,title:"Battery inspection",status:"open",created_at:new Date().toISOString()}];
    else if(path==="/partner-matching/dashboard")data={garage:null,requests:role==="mechanic"?[
      {id:9,title:"Battery inspection",status:"pending",distance_km:"3.5",offer_pkr:5000,expires_at:new Date(Date.now()+90000).toISOString()}
    ]:[]};
    else if(path==="/estimates/provider/profile"&&role==="mechanic")data={base_latitude:31.5,base_longitude:74.3,service_radius_km:50,is_available:true};
    else if(path==="/estimates/pricing/me"&&role==="mechanic")data=[{category:"general",service_price_pkr:5000}];
    else if(path==="/admin/accounts")data={rows:[]};
    else if(path==="/estimates/provider/profile"||path==="/admin/overview")data={};
    return Response.json(data);
  };
}

try{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base=process.argv.includes("--local-web")?"http://localhost:8082":
    process.argv.includes("--live-web")?new URL(process.env.EXPO_PUBLIC_AUTH_WEB_ORIGIN).origin:"http://127.0.0.1:"+server.address().port;
  const port=await waitFor(async()=>(await readFile(join(profile,"DevToolsActivePort"),"utf8").catch(()=>"")).split("\n")[0],"browser startup");
  const tabs=await (await fetch("http://127.0.0.1:"+port.trim()+"/json/list")).json();
  socket=new WebSocket(tabs.find(t=>t.type==="page"&&t.url==="about:blank").webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  let seq=0;
  const pending=new Map(),errors=[];
  socket.onmessage=({data})=>{
    const msg=JSON.parse(data);
    if(msg.id){const done=pending.get(msg.id);pending.delete(msg.id);done?.(msg);}
    if(msg.method==="Runtime.exceptionThrown")errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
  };
  function send(method,params={}){
    const id=++seq;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(id);reject(Error("Browser timed out on "+method+" "+(params.url||"")))},
        method==="Page.navigate"&&process.argv.includes("--live-web")?60000:20000);
      pending.set(id,msg=>{clearTimeout(timer);msg.error?reject(Error(msg.error.message)):resolve(msg.result)});
      socket.send(JSON.stringify({method,params,id}));
    });
  }
  async function js(expression){
    const r=await send("Runtime.evaluate",{expression,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
    return r.result.value;
  }
  async function expect(expression,label){
    try{await waitFor(async()=>{assert.deepEqual(errors,[]);return js(expression)},label);}
    catch(e){console.error(await js("location.pathname+' '+document.body.innerText.slice(0,350)"));throw e;}
  }
  await send("Page.enable");await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:"("+mockServices.toString()+")()"});
  async function navigateDocument(method,params) {
    const id=await js("performance.timeOrigin");
    await send(method,params);
    await expect("performance.timeOrigin!=="+id+" && !!window.testCalls","new document");
  }
  const nav=path=>navigateDocument("Page.navigate",{url:base+path});
  if(process.argv.includes("--signup")){
    await nav("/");
    await js("sessionStorage.setItem('signed-out','1')");
    await nav("/");
    await expect("document.body.innerText.includes('Create account')","signup link");
    await js("document.querySelector('.ev-switch button').click()");
    await expect("document.body.innerText.includes('Step 1')","role step");
    await js("document.querySelector('form button[type=submit]').click()");
    await expect("document.body.innerText.includes('Step 2')","contact step");
    await js(`document.querySelector('input[name=full_name]').value='Test Owner';
      const mail=document.querySelector('input[type=email]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(mail,'owner@example.test');
      mail.dispatchEvent(new Event('input',{bubbles:true}));`);
    await js("document.querySelector('form button[type=submit]').click()");
    await expect("document.body.innerText.includes('Step 3') && !!document.querySelector('#terms')","password step");
    await js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Back').click()");
    await expect("document.querySelector('input[name=full_name]').value==='Test Owner' && document.querySelector('input[type=email]').value==='owner@example.test'","preserved contact details");
    console.log("Signup stages passed");
  }else if(process.argv.includes("--verification")){
    await nav("/");
    await js("sessionStorage.setItem('test-role','pending')");
    await nav("/");
    const click=label=>js("[...document.querySelectorAll('button')].find(b=>b.textContent==="+JSON.stringify(label)+").click()");
    await expect("document.body.innerText.includes('Complete application')","incomplete provider");
    await click("Complete application");
    await expect("!!document.querySelector('dialog input[name=phone]')","application form");
    await js(`(()=>{
      window.fill=data=>{for(const [name,value] of Object.entries(data))
        document.querySelector('dialog [name='+name+']').value=value;};fill({phone:'03001234567'});
      navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:31.5,longitude:74.3,accuracy:10}});
      window.attach=i=>{
        const input=document.querySelectorAll('dialog input[type=file]')[i];
        if(input.accept.includes('pdf')){
          const transfer=new DataTransfer();transfer.items.add(new File(['%PDF-1.7 sample'],"sample.pdf",{type:"application/pdf"}));
          input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));return;
        }
        const canvas=document.createElement('canvas');
        const ctx=canvas.getContext('2d');ctx.fillRect(0,0,150,150);
        canvas.toBlob(blob=>{const transfer=new DataTransfer();transfer.items.add(new File([blob],"sample.png",{type:"image/png"}));
          input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))});
      };
    })()`);
    const upload=async()=>{
      await js("attach(0)");
      await expect("!!document.querySelector('dialog [data-profile-crop],dialog a[download]') && !document.querySelector('dialog fieldset').disabled","sample upload");
    };
    const next=async name=>{
      await click("Continue");
      await expect("document.querySelector('dialog [data-step-title]')?.textContent==="+JSON.stringify(name),name);
    };
    await upload();
    await expect("document.querySelectorAll('dialog input[type=range]').length===3","crop controls");
    await js(`(()=>{
      const slider=document.querySelectorAll('dialog input[type=range]')[1];
      window.beforeCrop=document.querySelector('dialog canvas').toDataURL();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(slider,'0.4');
      slider.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await expect("document.querySelector('dialog canvas').toDataURL()!==window.beforeCrop","photo repositioning");
    await js("window.cropped=document.querySelector('dialog canvas').toDataURL('image/jpeg',0.86)");
    await next("Training and proof");
    await js("fill({training:'With an ustad',evidence:'Ustad reference',experience:3})");
    await upload();
    await next("Skills and tools");
    await js("fill({specialty:'Electric car',tools:'Hand tools',details:'EV repair specialist'})");
    await next("Service area");
    await js("fill({city:'Lahore',address:'Main street'})");
    await js(`(()=>{
      const input=document.querySelector('dialog input[type=search]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Lahore');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    })()`);
    await click("Search");
    await expect("document.querySelector('dialog').innerText.includes('Lahore, Pakistan')","city search");
    await click("Lahore, Pakistan");
    await click("Use current location");
    await expect("document.querySelector('dialog').innerText.includes('Current location selected')","GPS pin");
    await next("Review application");
    await expect("!!document.querySelector('dialog img') && !!document.querySelector('dialog a[download]') && document.querySelector('dialog').innerText.includes('With an ustad')","review details");
    await click("Back");
    await expect("document.querySelector('dialog').innerText.includes('Saved pin selected') && document.querySelector('dialog [name=city]').value==='Lahore'","preserved service area");
    await next("Review application");
    await click("Submit for verification");
    await expect("document.body.innerText.includes('Awaiting approval')","pending application");
    await expect("JSON.parse(sessionStorage.sent).photo===window.cropped && JSON.parse(sessionStorage.sent).latitude===31.5 && JSON.parse(sessionStorage.sent).credential.startsWith('data:application/pdf')","PDF and GPS submitted");
    await expect("document.body.innerText.includes('Check status')","status button");
    const reads=await js("testCalls.filter(p=>p==='/auth/roles').length");
    await click("Check status");
    await expect("testCalls.filter(p=>p==='/auth/roles').length>"+reads+" && document.body.innerText.includes('still awaiting admin approval')","fresh pending status");
    await js("sessionStorage.setItem('test-role','mechanic')");
    await click("Check status");
    await expect("document.body.innerText.includes('Mechanic overview')","approval opens workspace");
    await js("sessionStorage.setItem('test-role','admin')");
    await nav("/workspace");
    await expect("document.body.innerText.includes('Administration')","control panel");
    await click("Team");
    await expect("document.body.innerText.includes('Primary admin')","team membership");
    await nav("/applications");
    await expect("document.body.innerText.includes('Test Driver')","review queue");
    await click("Review");
    await expect("!!document.querySelector('dialog select')","decision form");
    await expect("document.querySelector('dialog').innerText.includes('Ustad reference') && document.querySelector('dialog').innerText.includes('Electric car')","training visible to admin");
    await js("const choice=document.querySelector('dialog select');choice.value='approved';choice.dispatchEvent(new Event('change',{bubbles:true}))");
    await click("Save decision");
    await expect("sessionStorage.decided && JSON.parse(sessionStorage.decided).decision==='approved' && document.body.innerText.includes('All caught up')","admin approval");
    assert.deepEqual(errors,[]);
    console.log("Provider application, sample uploads, admin team and approval passed");
  }else if(process.argv.includes("--map-focus")){
    await nav("/stations");
    await expect("!!document.querySelector('.ev-map')","station map");
    await js(`document.querySelector('.ev-map').scrollIntoView();
      window.centered=selector=>{
        const pin=document.querySelector('.ev-map '+selector)?.getBoundingClientRect();
        const box=document.querySelector('.ev-map').getBoundingClientRect();
        return !!pin&&Math.abs(pin.left+pin.width/2-box.left-box.width/2)<3&&Math.abs(pin.top+pin.height/2-box.top-box.height/2)<3;
      };
      window.clickText=t=>[...document.querySelectorAll('main button')].find(b=>b.textContent===t).click();
      navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:31.521,longitude:74.331,accuracy:5}})`);
    await expect("!!document.querySelector('.ev-map .leaflet-marker-icon')","Leaflet markers");
    await js("clickText('Use my location')");
    await expect("centered('.provider')","map centered on GPS");
    await expect("document.querySelector('main section.ev-panel h3').innerText.includes('Charge hub')","verified first even with closer public station");
    await js("clickText('Show on map')");
    await expect("centered('.selected')","map centered on selected site");
    await js("const city=document.querySelector('select[aria-label=\"All cities\"]');city.value='Lahore';city.dispatchEvent(new Event('change',{bubbles:true}))");
    await expect("centered('.public') && !document.body.innerText.includes('Charge hub')","city results centered independently of GPS");
    await js("clickText('Use my location')");
    await expect("centered('.provider') && document.body.innerText.includes('Charge hub')","GPS after city selection");
    console.log("GPS, station and city centering plus verified-first order passed");
  }else if(process.argv.includes("--public")){
    const click=t=>js("[...document.querySelectorAll('main button')].find(b=>b.textContent==="+JSON.stringify(t)+").click()");
    await nav("/stations");
    await expect("document.body.innerText.includes('Public plug')","public station");
    await js("const filter=document.querySelector('select[aria-label=Verification]');filter.value='public';filter.dispatchEvent(new Event('change',{bubbles:true}))");
    await expect("!document.body.innerText.includes('Swap hub')&&document.body.innerText.includes('Unverified / Public listing')","public filter");
    await js("sessionStorage.setItem('test-role','station_operator')");
    await nav("/station");
    await expect("document.body.innerText.includes('Find station')","claim panel");
    await click("Find station");
    await expect("document.body.innerText.includes('Claim station')","claim button");
    await click("Claim station");
    await js("document.querySelector('textarea[name=evidence]').value='Manager at the local charging site'");
    await click("Submit claim");
    await expect("!!sessionStorage.claim","claim submitted");
    await js("sessionStorage.setItem('test-role','admin')");
    await nav("/workspace");
    await expect("document.body.innerText.includes('Review claims')","admin panel");
    await click("Review claims");
    await expect("document.body.innerText.includes('Approve claim')","admin claim");
    await js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Approve claim').form.querySelector('textarea').value='Confirmed ownership'");
    await click("Approve claim");
    await expect("sessionStorage.reviewed==='approved'","claim approved");
    console.log("Public filter and claim review passed");
  }else if(process.argv.includes("--station-form")){
    await nav("/");
    await js("sessionStorage.setItem('test-role','station_operator')");
    await nav("/station?new=1");
    await expect("!!document.querySelector('[name=hoursMode]')","new station");
    await js(`window.enter=(k,v)=>{
      const el=document.querySelector('form [name='+k+']');
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,v);
      el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
    };navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:31.5,longitude:74.3,accuracy:10}})`);
    const fill=async data=>{for(const [k,v] of Object.entries(data))await js("enter("+JSON.stringify(k)+","+JSON.stringify(v)+")")};
    const click=text=>js("[...document.querySelectorAll('main button,main .ev-check')].find(b=>b.textContent.trim()==="+JSON.stringify(text)+").click()");
    await fill({name:"Test hub",city:"Lahore",address:"Mall Road",contact_phone:"garbage",hoursMode:"daily"});
    await expect("!document.querySelector('[name=contact_phone]').checkValidity()","phone validation");
    await fill({contact_phone:"+92 300 1234567",start:"20:00",end:"06:00"});
    await click("Continue");
    await expect("!!document.querySelector('[name=service]')","compatibility step");
    await click("Continue");
    await expect("document.body.innerText.includes('Choose at least one')","EV selection required");
    await fill({service:"both",swap_network:"Sample network"});
    await click("Car");await click("CCS2");await click("Continue");
    await expect("document.body.innerText.includes('overnight')","overnight schedule");
    await click("Parking");await click("Use current location");
    await expect("document.body.innerText.includes('Current location selected')","station pin");
    await click("Save station");
    await expect("sessionStorage.site && document.body.innerText.includes('Test hub') && [...document.querySelectorAll('main button')].some(b=>b.textContent==='Edit'&&!b.matches(':disabled'))","saved station");
    const site=await js("JSON.parse(sessionStorage.site)");
    assert.deepEqual(site.connector_types,["CCS2"]);assert.equal(site.facilities,"Parking");
    assert.equal(site.swap_network,"Sample network");assert.equal(site.latitude,31.5);
    await click("Edit");
    await expect("document.querySelector('[name=start]')?.value==='20:00'","restored hours");
    await click("Continue");await fill({service:"swap"});await click("Continue");await click("Save station");
    await expect("JSON.parse(sessionStorage.site).connector_types.length===0","removed unused connectors");
    assert.deepEqual(errors,[]);
    console.log("Station creation, editing and validation passed");
  }else if(process.argv.includes("--stations")){
    await nav("/stations");
    await expect("document.body.innerText.includes('Swap hub') && document.body.innerText.includes('Charge hub')","station directory");
    await js("const filter=document.querySelector('select[aria-label=\"Station service\"]');filter.value='swap';filter.dispatchEvent(new Event('change',{bubbles:true}))");
    await expect("!document.body.innerText.includes('Charge hub') && document.body.innerText.includes('Swap hub')","swap filter");
    await js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Report a problem').click()");
    await expect("!!document.querySelector('dialog textarea')","report form");
    await js("document.querySelector('dialog textarea').value='Broken port'; document.querySelector('dialog form').requestSubmit()");
    await expect("document.body.innerText.includes('Report #23 submitted')","report sent");
    await js("sessionStorage.setItem('test-role','admin')");
    await nav("/workspace");
    await expect("document.body.innerText.includes('Broken port')","admin station reports");
    await js("document.querySelector('textarea[name=note]').value='Confirmed';document.querySelector('button[value=resolved]').click()");
    await expect("testCalls.includes('/stations/reports/23') && document.body.innerText.includes('Report resolved')","resolution");
    await js("sessionStorage.setItem('test-role','roadside_partner')");
    await nav("/jobs");
    await expect("document.body.innerText.includes('Start live sharing')","provider sharing controls");
    await js("navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:31.51,longitude:74.3,accuracy:10}});[...document.querySelectorAll('button')].find(b=>b.textContent==='Start live sharing').click()");
    await expect("testCalls.includes('/tracking/sessions/12/location') && document.body.innerText.includes('Live sharing on')","live position");
    await js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Stop sharing').click()");
    await expect("document.body.innerText.includes('Start live sharing')","sharing stopped");
    console.log("Station filters, reporting, admin review and GPS controls passed");
  }else if(process.argv.includes("--mechanic")){
    await nav("/");
    await js("sessionStorage.setItem('test-role','mechanic')");
    await nav("/workspace");
    await expect("document.body.innerText.includes('Battery inspection')","mechanic queue");
    await js("document.querySelector('.ev-map').scrollIntoView()");
    await expect("!!document.querySelector('.leaflet-overlay-pane path')","coverage map");
    await expect("testCalls.filter(p=>p==='/partner-matching/dashboard').length>=2","automatic queue refresh");
    await expect("document.body.innerText.includes('Battery inspection') && !!document.querySelector('.leaflet-overlay-pane path')","mechanic coverage after refresh");
    await js("[...document.querySelectorAll('.ev-task')].find(e=>e.textContent.includes('Battery inspection')).click()");
    await expect("location.pathname==='/mechanic-requests' && document.body.innerText.includes('Accept offer')","open incoming offer");
    console.log("Mechanic coverage, queue refresh and offer navigation passed");
  }else{
  await nav("/");await expect("document.querySelector('.ev-shell')!==null","owner sign-in");
  const roles={
    ev_owner:["/","/garage","/request-mechanic","/partner-matching","/stations","/maintenance","/invoices"],
    mechanic:["/workspace","/mechanic-requests","/jobs","/history","/statements","/pricing"],
    partner:["/workspace","/partner-dashboard","/jobs","/history","/statements","/partner-garage","/pricing"],
    roadside_partner:["/workspace","/roadside","/jobs","/history","/statements","/pricing"],
    station_operator:["/workspace","/station","/station-map"],
    admin:["/workspace","/accounts","/applications","/rules"]
  };
  for(const [role,paths] of Object.entries(roles)){
    await js("sessionStorage.setItem('test-role',"+JSON.stringify(role)+")");
    await nav(paths[0]);
    await expect("document.querySelectorAll('aside nav button').length==="+paths.length,"navbar for "+role);
    for(const [index,path] of paths.entries()){
      await js("document.querySelectorAll('aside nav button')["+index+"].click()");
      // Expo keeps inactive pages mounted. Only inspect the visible route.
      const shown="location.pathname==="+JSON.stringify(path)+" && [...document.querySelectorAll('main')].some(m=>m.querySelector('h1')?.checkVisibility({visibilityProperty:true}) && !m.querySelector('.ev-skeleton'))";
      await expect(shown,role+" link "+path);
      await navigateDocument("Page.reload",{});
      await expect(shown,role+" refresh "+path);
      if(path==="/stations")assert(!(await js("testCalls.includes('/vehicles')")),"Station page fetched vehicles");
      if(path!=="/")assert((await js("testCalls.filter(p=>p==='/auth/sync').length"))<=1,"Duplicate profile sync");
    }
    console.log(role+" navbar and refresh passed");
  }
  await js("sessionStorage.setItem('test-role','ev_owner')");
  await nav("/garage");await expect("document.querySelector('main h1')?.innerText==='My garage'","garage");
  await js("document.querySelectorAll('aside nav button')[4].click()");
  await expect("location.pathname==='/stations'","stations");await js("history.back()");
  await expect("location.pathname==='/garage'","Back");await js("history.forward()");
  await expect("location.pathname==='/stations'","Forward");
  await expect("[...document.querySelectorAll('main h1')].some(e=>e.checkVisibility({visibilityProperty:true}) && e.innerText==='Charging stations')","station page after Forward");
  await js("[...document.querySelectorAll('.ev-bell')].findLast(e=>e.checkVisibility({visibilityProperty:true})).click()");
  await expect("document.querySelector('dialog')?.innerText.includes('Open request')","notification");
  await js("[...document.querySelectorAll('dialog button')].find(b=>b.textContent==='Open request').click()");
  await expect("location.search.includes('request=11') && document.body.innerText.includes('Battery inspection')","notification deep link");
  await js("[...document.querySelectorAll('.ev-profile')].findLast(e=>e.checkVisibility({visibilityProperty:true})).click()");
  await expect("document.querySelector('dialog')?.innerText.includes('Switch')","role menu");
  await js("window.testDocument='original';[...document.querySelectorAll('dialog button')].find(b=>b.textContent.trim()==='Switch').click()");
  await expect("location.pathname==='/workspace' && document.body.innerText.includes('Mechanic overview')","role switch");
  assert.equal(await js("window.testDocument"),"original","Role switch reloaded the document");
  await nav("/accounts");await expect("location.pathname==='/workspace'","forbidden admin route");
  await nav("/missing-page");await expect("document.body.innerText.includes('Page not found')","unknown route");
  await js("sessionStorage.setItem('signed-out','1')");await nav("/garage");
  await expect("location.pathname==='/' && new URLSearchParams(location.search).get('next')==='/garage'","signed-out deep link");
  assert.deepEqual(errors,[]);
  console.log("History, role switch, notification and protected links passed");
  }
}finally{
  socket?.close();browser.kill();server.closeAllConnections();server.close();
  await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:300}).catch(()=>{});
}
