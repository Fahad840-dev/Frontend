import {phoneProps} from "./web/FormFields";
import { useState, type FormEvent } from "react";
import VerificationCode from "./VerificationCode";
import { EyeIcon, GoogleIcon } from "./Icons";
import { Brand, Icon, Landscape } from "./web/Art";
import { Dialog } from "./web/Controls";
import { getAuthErrorMessage, requestPasswordReset, signInWithEmail, signInWithGoogle, signUpWithEmail } from "@/lib/auth";
import type { PendingSignupProfile } from "@/lib/api";
import { ROLE_META, SELF_SIGNUP_STAFF_ROLES } from "@/lib/roles";

type Props = {onPendingSignup: (value: PendingSignupProfile | null) => void};

export default function AuthScreen({onPendingSignup}: Props) {
  const [mode, setMode] = useState<"login"|"signup"|"forgot"|"verify">("login");
  const [email, setEmail] = useState("");
  const [verifyEmail,setVerifyEmail] = useState("");
  const [role, setRole] = useState<PendingSignupProfile["role"]>("ev_owner");
  const [busy,setBusy] = useState(false);
  const [show,setShow] = useState(false);
  const [doc,setDoc] = useState("");
  const [error,setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has("auth_error") || params.has("error") ? "Google sign-in was interrupted. Please try again." : "";
  });
  const [message,setMessage] = useState("");
  const [step,setStep]=useState(0);
  const signup = mode==="signup";
  const forgot = mode==="forgot";
  const verifying = mode==="verify";

  function switchPage(next:typeof mode){
    setStep(0); setMode(next); setMessage(""); setError(""); setShow(false); setVerifyEmail("");
  }
  async function submit(event?:FormEvent<HTMLFormElement>){
    event?.preventDefault();
    if(busy) return;
    if(event && signup && step<2){
      if(step===1 && String(new FormData(event.currentTarget).get("full_name")||"").trim().length<2){
        setError("Enter your name."); return;
      }
      if(step===1 && role==="mechanic" && !/^\+?[0-9]{7,15}$/.test(String(new FormData(event.currentTarget).get("phone")).replace(/[ ()-]/g,""))){
        setError("Enter a contact number with 7 to 15 digits."); return;
      }
      setError(""); setStep(step+1); return;
    }
    if(verifying){
      setVerifyEmail(email.trim());
      return;
    }
    setBusy(true); setError(""); setMessage(""); setVerifyEmail("");
    try {
      if(!event) return await signInWithGoogle();
      const values = new FormData(event.currentTarget);
      const password = String(values.get("password"));
      if(forgot){
        await requestPasswordReset(email.trim());
        setMessage("If this address has an account, a reset link is on its way. Check your inbox.");
      } else if(signup){
        const full_name = String(values.get("full_name")).trim();
        if(full_name.length<2) throw new Error("Please enter your full name.");
        const profile={role,full_name,phone:String(values.get("phone")||"").trim()||undefined};
        try { sessionStorage.setItem("ev-signup",JSON.stringify({profile,email:email.trim().toLowerCase(),until:Date.now()+3600000})); } catch {}
        onPendingSignup(profile);
        await signUpWithEmail(email.trim(),password,full_name);
      } else {
        await signInWithEmail(email.trim(),password);
      }
    } catch(e) {
      onPendingSignup(null);
      const reason = getAuthErrorMessage(e,"Please try again.");
      const code = e && typeof e==="object" && "code" in e ? String(e.code).toLowerCase() : "";
      if(event && !forgot && (["email_not_verified","email_verification_required"].includes(code)
          || /email (verification (is )?required|is (not verified|unverified)|not verified)/i.test(reason))){
        switchPage("verify");
        setVerifyEmail(email.trim());
      } else {
        if(signup){try{sessionStorage.removeItem("ev-signup")}catch{}}
        setError(reason);
      }
    } finally { setBusy(false); }
  }

  return <div className="ev ev-auth">
    <section className="ev-poster">
      <Brand/>
      <div className="ev-intro">
        <h1>Your EV, <br/>in <em>good hands.</em></h1>
        <p>Book a service, find a charging station or get roadside help across Pakistan.</p>
      </div>
      <Landscape/>
    </section>
    <section className="ev-sign">
      <div className="ev-form-wrap">
        <div className="ev-small-logo"><Brand/></div>
        <h2>{verifying?"Verify your email":signup?["Choose your role","Your details","Secure your account"][step]:forgot?"Reset your password":"Welcome back"}</h2>
        <p>{verifying?"Request a code or enter one you already received.":signup?"Step "+(step+1)+" of 3 - "+["Account type","Contact information","Password and consent"][step]:forgot?"Enter your email and we’ll send a reset link.":"Sign in to your EV Care account."}</p>
        {verifying && verifyEmail ? <VerificationCode email={verifyEmail} onVerified={()=>{switchPage("login");setMessage("Email verified. Sign in to open your account.")}}/> :
        <form key={mode} onSubmit={submit} className="ev-fields">
          {signup&&<>
            <progress aria-label="Signup progress" style={{width:"100%",accentColor:"var(--green)"}} max={3} value={step+1}/>
            <label style={{display:step===0?undefined:"none"}}>Account type<select value={role} onChange={e=>setRole(e.target.value as typeof role)}>
              {(["ev_owner",...SELF_SIGNUP_STAFF_ROLES] as (typeof role)[]).map(key=><option value={key} key={key}>{ROLE_META[key].label}</option>)}
            </select>{role!=="ev_owner"&&<small>{role==="mechanic"?"After email verification, add your training, tools and service area. An admin reviews your application before you can go online.":"Verify your email and complete admin review before going online."}</small>}</label>
            <label style={{display:step===1?undefined:"none"}}>Full name<input required={step===1} minLength={2} name="full_name" autoComplete="name" maxLength={100} placeholder="Your full name"/></label>
          </>}
          <label style={{display:signup&&step!==1?"none":undefined}}>Email address<span className="ev-input"><Icon name="mail"/><input disabled={signup&&step===0} required={!signup||step===1} autoCapitalize="none" spellCheck={false} autoComplete="email" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
          {signup&&<label style={{display:step===1?undefined:"none"}}>Phone number{role!=="mechanic"&&" (optional)"}<input {...phoneProps} required={step===1&&role==="mechanic"} name="phone" maxLength={20}/></label>}
          {!forgot&&!verifying&&(!signup||step===2)&&<div className="ev-field">
            <div className="ev-between"><label htmlFor="ev-password">Password</label>{!signup&&<button className="ev-link" type="button" onClick={()=>switchPage("forgot")}>Forgot password?</button>}</div>
            <span className="ev-input"><Icon name="lock"/><input id="ev-password" name="password" type={show?"text":"password"} autoComplete={signup?"new-password":"current-password"} minLength={signup?12:1} maxLength={128} required placeholder={signup?"At least 12 characters":"Enter your password"}/>
              <button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(!show)}><EyeIcon size={19} off={show}/></button></span>
          </div>}
          {signup&&step===2&&<div className="ev-check"><input id="terms" required type="checkbox"/><span><label htmlFor="terms">I agree to the </label>{["Terms of Service","Privacy Policy"].map((d,i)=><span key={d}>{i===1?" and ":""}<button className="ev-link" type="button" onClick={()=>setDoc(d)}>{d}</button></span>)}</span></div>}
          {error&&<div role="alert" className="ev-error">{error}</div>}
          {message&&<div role="status" className="ev-success">{message}</div>}
          {signup&&step>0&&<button type="button" className="ev-link" disabled={busy} onClick={()=>{setError("");setStep(step-1)}}>Back</button>}
          <button disabled={busy} className="ev-btn primary" type="submit">{busy?"Please wait…":verifying?"Continue":signup?(step===2?"Create account":"Continue"):forgot?"Send reset link":"Sign in"}<Icon name="arrow" size={18}/></button>
        </form>}
        {mode==="login"&&<>
          <button className="ev-link" type="button" disabled={busy} onClick={()=>switchPage("verify")}>Verify my email</button>
          <div className="ev-or">or</div>
          <button className="ev-btn outline" disabled={busy} onClick={()=>submit()}><GoogleIcon/>Continue with Google</button>
        </>}
        <p className="ev-switch">{mode==="login"?"New to EV Care? ":signup?"Already have an account? ":""}<button className="ev-link" disabled={busy} onClick={()=>switchPage(mode==="login"?"signup":"login")}>{mode==="login"?"Create account":signup?"Sign in":"Back to sign in"}</button></p>
      </div>
    </section>
    {doc&&<Dialog title={doc} close={()=>setDoc("")}><p>{doc==="Terms of Service"?"EV Care connects EV owners and service providers for maintenance and roadside assistance. Full legal terms will be published before production launch.":"EV Care uses Neon Auth to secure your account and sends your session token to the EV Care API. Full privacy documentation will be published before production launch."}</p></Dialog>}
  </div>;
}
