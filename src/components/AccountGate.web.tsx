import type {AccountGateProps} from "./AccountGate";
import VerificationCode from "./VerificationCode";
import {AccountRoles} from "./web/AccountRoles";
import {SELF_SIGNUP_STAFF_ROLES,ROLE_META,type RoleKey} from "@/lib/roles";
import {Brand,Icon,Landscape} from "./web/Art";

export default function AccountGate({profile,error,retry,onSignOut}:AccountGateProps){
  const staff=profile?.requested_staff_role;
  const verify=profile?.is_verified===false;
  const choose=profile&&!staff&&!verify;
  return <div className="ev ev-auth">
    <section className="ev-poster">
      <Brand/>
      <div className="ev-intro"><h1>EV care, <br/><em>made simple.</em></h1></div>
      <Landscape/>
    </section>
    <section className="ev-sign">
      <div className="ev-form-wrap ev-stack">
        <div className="ev-small-logo"><Brand/></div>
        <span className="ev-tile"><Icon name={staff?"clock":choose?"user":"refresh"}/></span>
        <h2>{verify?"Verify your email":staff?"Provider verification":choose?"Choose an account type":"Couldn’t load your profile"}</h2>
        {verify?<p>Verify your address and sign in again to continue.</p>:
        staff?<p>Check your application below. You can use an owner account while you wait.</p>:
        choose?<p>Choose your first role. You can add more from your account menu.</p>:null}
        {verify && profile?.email && <VerificationCode key={profile.email} email={profile.email}/>}
        {error&&<div className="ev-error" role="alert">{error}</div>}
        {choose?<div className="ev-stack">
          {(["ev_owner", ...SELF_SIGNUP_STAFF_ROLES] as RoleKey[]).map(key=><button key={key} className="ev-btn outline" onClick={()=>retry(key)}>{ROLE_META[key].label}<Icon name="next" size={17}/></button>)}
        </div>:(!staff||verify)&&<button className="ev-btn primary" onClick={()=>retry()}>{verify?"Check email verification":"Retry"}</button>}
        {staff&&profile&&!verify&&<AccountRoles profile={profile}/>}
        <button className="ev-link" onClick={onSignOut}>Sign out</button>
      </div>
    </section>
  </div>;
}
