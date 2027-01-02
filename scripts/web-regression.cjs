// Offline regressions for role routes, data-dependent rendering and session races.
const assert = require("node:assert/strict");
const {test} = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const {createRequire} = require("node:module");
const root = path.resolve(__dirname,"../src");

function application(fixtures = {}) {
  const cache = new Map();
  function load(name,dir=root) {
    if (Object.hasOwn(fixtures,name)) return fixtures[name];
    if (name.endsWith(".png")) return 1;
    if (!name.startsWith(".") && !name.startsWith("@/")) return require(name);
    const base = name.startsWith("@/") ? path.join(root,name.slice(2)) : path.resolve(dir,name);
    const file = [base,...[".web.tsx",".tsx",".ts",".js"].map(ext=>base+ext)].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
    assert(file,"Unknown module "+name);
    if(cache.has(file))return cache.get(file);
    const exports={};cache.set(file,exports);
    const source=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,
      jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    Function("exports","require",source)(exports,id=>load(id,path.dirname(file)));
    return exports;
  }
  return load;
}

test("every navbar link exists and matches the role's route permissions",()=>{
  const {NAV_BY_ROLE,canOpenStaffPage}=application()("@/components/staffLinks");
  const paths=fs.readdirSync(path.join(root,"app/(staff)")).filter(f=>f.endsWith(".js")).map(f=>"/"+f.slice(0,-3));
  for(const [role,links] of Object.entries(NAV_BY_ROLE)){
    assert.equal(new Set(links.map(l=>l.href)).size,links.length);
    for(const link of links)assert(paths.includes(link.href),link.href);
    for(const route of paths)assert.equal(canOpenStaffPage(role,route+"/"),links.some(l=>l.href===route),role+route);
    assert.equal(canOpenStaffPage(role,"/unknown"),false);
  }
  for(const route of paths)assert(Object.values(NAV_BY_ROLE).some(links=>links.some(l=>l.href===route)),route);
});

test("parallel profile reads share one request and stale responses cannot overwrite a role switch or sign-out",async()=>{
  let user={uid:"one"}, listener, finish, calls=0;
  const load=application({"@/lib/auth":{getAuthUser:()=>user,subscribeAuth:fn=>listener=fn},
    "@/lib/api":{apiRequest:()=>{calls++;return new Promise(resolve=>finish=resolve)}},
    "@/lib/variant":{EXPECTED_CLIENT:"web"}});
  const {fetchSessionProfile:get,setSessionProfile:set}=load("@/lib/session");
  const first=get(),second=get();assert.equal(calls,1);
  finish({role:"ev_owner"});assert.equal((await first).role,"ev_owner");await second;
  const stale=get(true);set({role:"mechanic"});finish({role:"ev_owner"});
  await assert.rejects(stale,/Session changed/);assert.equal((await get()).role,"mechanic");
  const previous=get(true);user=null;listener();finish({role:"mechanic"});await assert.rejects(previous,/Session changed/);
  await assert.rejects(get(),/sign in/);
});

test("automatic updates pause when hidden, avoid overlapping reads, and resume when visible",async()=>{
  const doc=new EventTarget(),win=new EventTarget();
  global.document=doc;global.window=win;
  let calls=0,finish;
  try{
    const {visibleRefresh}=application()("@/lib/visibleRefresh");
    const stop=visibleRefresh(()=>{calls++;return new Promise(resolve=>finish=resolve)},20000);
    win.dispatchEvent(new Event("online"));assert.equal(calls,1);
    finish();await Promise.resolve();doc.hidden=true;doc.dispatchEvent(new Event("visibilitychange"));assert.equal(calls,1);
    doc.hidden=false;doc.dispatchEvent(new Event("visibilitychange"));assert.equal(calls,2);
    stop();finish();await Promise.resolve();win.dispatchEvent(new Event("online"));assert.equal(calls,2);
  }finally{delete global.document;delete global.window;}
});

test("staff pages and owner workflows render with API-shaped data",()=>{
  let role,route,params={};
  const fixtures={
    "/admin/overview":{manual_review:false}, "/admin/accounts?q=&page=1":{rows:[]},
    "/partner-matching/dashboard":{requests:[],garage:null}, "/estimates/provider/profile":{},
    "/issues":[{id:11,title:"Battery inspection",status:"open",created_at:"2026-01-01"}],
    "/tracking/sessions/by-job/mechanic/9":{status:"en_route",destination_lat:31,destination_lng:74,eta_seconds:120},
    "/stations/mine":[{id:1,name:"Central charger",address:"Centre",status:"available",city:"Lahore",connector_types:["CCS"],latitude:31,longitude:74}]
  };
  const lib=application({
    "expo-router":{useRouter:()=>({}),usePathname:()=>route,useLocalSearchParams:()=>params},
    "react-native":{Platform:{OS:"web"}},
    "@/lib/session":{useSessionProfile:()=>({profile:{id:1,role}})},
    "@/lib/api":{apiRequest:()=>{},formatRole:s=>s,VEHICLE_ASSETS:{"test":{label:"Test EV"}},ISSUE_CATEGORIES:[{value:"general",label:"General",minBudget:2500,defaultBudget:5000}],EMERGENCY_TYPES:[]},
    "@/lib/useData":{useData:paths=>({data:paths.map(p=>fixtures[p]??[]),loading:false,refresh:()=>{},run:()=>{}})},
    "./web/Shell":{Shell:({children})=>children},"./Shell":{Shell:({children})=>children},
    "./web/Art":{Icon:()=>null},"./Art":{Icon:()=>null},
    "../../screens/owner/LiveStatusScreen":{default:()=>null},
  });
  const {NAV_BY_ROLE}=lib("@/components/staffLinks");
  const workspace=lib("@/components/web/Workspace"),dispatch=lib("@/components/Dispatch");
  const screens={"/workspace":workspace.Workspace,"/jobs":dispatch.Provider,"/history":dispatch.Provider,"/statements":workspace.Statements,
    "/pricing":dispatch.Pricing,"/accounts":workspace.Accounts,"/applications":dispatch.Applications,"/rules":workspace.Rules,
    "/station-map":workspace.StationMap,"/station":dispatch.StationList,"/partner-garage":dispatch.GarageProfile,
    "/mechanic-requests":dispatch.Provider,"/partner-dashboard":dispatch.Provider,"/roadside":dispatch.Provider};
  for(const [r,links] of Object.entries(NAV_BY_ROLE)){role=r;for(const {href} of links){
    route=href;const html=renderToStaticMarkup(React.createElement(screens[route]));assert.match(html,/<h1>/,role+route);
  }}
  role="mechanic";
  route="/mechanic-requests";
  const offline=renderToStaticMarkup(React.createElement(dispatch.Provider));
  assert.match(offline,/Use current location/);
  assert.match(offline,/Search map/);
  assert.doesNotMatch(offline,/Latitude|Longitude/);
  assert.match(offline,/Go online within/);
  fixtures["/estimates/provider/profile"]={is_available:true,base_latitude:31.5,base_longitude:74.3,service_radius_km:50};
  fixtures["/estimates/pricing/me"]=[{category:"general",service_price_pkr:5000}];
  fixtures["/partner-matching/dashboard"]={requests:[{id:9,status:"pending",title:"Battery inspection",distance_km:"3.5",expires_at:new Date(Date.now()+90000).toISOString()}]};
  const online=renderToStaticMarkup(React.createElement(workspace.Workspace));
  assert.match(online,/New requests nearby/);
  assert.match(online,/Battery inspection/);
  assert.match(online,/50 km service radius/);
  assert.match(online,/role="timer"/);
  const inbox=renderToStaticMarkup(React.createElement(dispatch.Provider));
  assert.match(inbox,/3.5 km/);
  assert.match(inbox,/Accept offer/);
  role="roadside_partner";route="/roadside";
  fixtures["/roadside/requests"]=[{id:2,status:"active",emergency_type:"breakdown",distance_km:"2.6"}];
  fixtures["/estimates/pricing/me"]=[{category:"roadside"}];
  assert.match(renderToStaticMarkup(React.createElement(dispatch.Provider)),/2.6 km/);
  role="ev_owner";
  params={create:"1"};
  assert.match(renderToStaticMarkup(React.createElement(dispatch.Owner)),/Find providers/);
  assert.match(renderToStaticMarkup(React.createElement(dispatch.Roadside)),/Request roadside help/);
  assert.match(renderToStaticMarkup(React.createElement(dispatch.Owner)),/Battery inspection/);
  params={job:"9",kind:"mechanic"};assert.match(renderToStaticMarkup(React.createElement(dispatch.Tracking)),/ETA 2 min/);
  assert.match(renderToStaticMarkup(React.createElement(workspace.OwnerStatements)),/No invoices yet/);
});

test("web email and Google flows use the expected session and callback",async()=>{
  const calls=[];
  let user=null;
  const adapter={
    getSession:async()=>({data:{user}}),
    signIn:{email:async input=>{calls.push(input.email);return {}},social:async input=>{calls.push(input);return {}}},
    signUp:{email:async input=>{calls.push(input.name);return {}}},
    signOut:async()=>{user=null}
  };
  global.window=Object.assign(new EventTarget(),{location:{origin:"https://demo.example",search:"?next=%2Fjobs"}});
  try{
    const auth=application({
      "react-native":{Platform:{OS:"web"}},"@react-native-async-storage/async-storage":{},
      "@/lib/apiUrl":{},"@/lib/neonWeb":{getNeonWebAuth:()=>({adapter})}
    })("@/lib/auth");
    await auth.initAuth();
    await assert.rejects(auth.signInWithEmail(" A@example.com ","password"),{code:"missing_session"});
    await assert.rejects(auth.signUpWithEmail("a@example.com","password"," Demo "),{code:"email_not_verified"});
    user={id:"1",email:"a@example.com",emailVerified:true};
    await auth.signInWithEmail(user.email,"password");
    assert.equal(auth.getAuthUser().uid,"1");
    await auth.signOut();
    assert.equal(auth.getAuthUser(),null);
    await auth.signInWithGoogle();
    assert.deepEqual(calls,["a@example.com","Demo","a@example.com",{
      provider:"google",callbackURL:"https://demo.example/?next=%2Fjobs",errorCallbackURL:"https://demo.example/?auth_error=google"
    }]);
  }finally{delete global.window}
});
