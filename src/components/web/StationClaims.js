import React,{useState} from "react";
import {apiRequest} from "@/lib/api";
import {useData} from "@/lib/useData";

export function StationClaims({admin=false}){
  const [open,toggle]=useState(false);
  const [query,search]=useState("");
  const [selected,pick]=useState(null);
  const state=useData(admin?["/stations/claims/list"]:["/stations/claims/list","/stations"]);
  const [claims=[],directory=[]]=state.data;
  const pending=claims.filter(c=>c.status==="pending");
  const rows=directory.filter(s=>s.verified===false&&[s.name,s.city,s.address].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const source=id=><a className="ev-link" href={"https://openchargemap.org/site/poi/details/"+id} target="_blank" rel="noreferrer">Open Charge Map #{id}</a>;
  return <section className="ev-panel ev-stack">
    <div className="ev-between"><h2>{admin?"Station claims ("+pending.length+")":"Claim a public station"}</h2>
      <button className="ev-link" aria-expanded={open} onClick={()=>{toggle(!open);if(!open)state.refresh()}}>{open?"Close":admin?"Review claims":"Find station"}</button>
    </div>
    {state.error&&<div className="ev-error" role="alert">{state.error}</div>}
    {state.notice&&<div className="ev-success" role="status">{state.notice}</div>}
    {open&&<>
      {admin?<>
        {!pending.length&&<small>No pending claims.</small>}
        {pending.map(q=><form key={q.id} className="ev-fields ev-panel" onSubmit={e=>{
          e.preventDefault();
          const decision=e.nativeEvent.submitter?.value;
          if(!decision)return;
          const note=new FormData(e.currentTarget).get("note");
          state.run(()=>apiRequest("/stations/claims/"+q.id,{method:"PATCH",body:JSON.stringify({decision,note})}),"Claim "+decision+".");
        }}>
          <strong>{q.name} / {q.city}</strong><small>{q.address}</small>{source(q.ocm_id)}
          <p>{q.full_name} / {q.email}</p><p>{q.evidence}</p>
          <label>Review note<textarea name="note" required minLength={3} maxLength={400} placeholder="Explain how you checked authorization"/></label>
          <div className="ev-row"><button disabled={state.busy} className="ev-btn outline" value="rejected">Reject claim</button>
            <button disabled={state.busy} className="ev-btn primary" value="approved">Approve claim</button></div>
        </form>)}
      </>:<>
        {claims.map(q=><div key={q.id}><strong>{q.name} / {q.status}</strong><small>{q.note}</small></div>)}
        <small>Listings adapted from Open Charge Map contributors (CC BY 4.0). An administrator must approve your claim. Once approved, refresh My stations and set availability.</small>
        <input type="search" aria-label="Find a public station" placeholder="Station, street or city" value={query} onChange={e=>{search(e.target.value);pick(null)}}/>
        <small>{rows.length} matches. Showing up to 10. Narrow by name or address.</small>
        {rows.slice(0,10).map(s=><div className="ev-stack" key={s.id}>
          <div className="ev-between"><div><strong>{s.name}</strong><small>{s.address}, {s.city}</small></div>
          {!pending.some(q=>q.station_id===s.id)&&<button type="button" className="ev-link" onClick={()=>pick(s.id)}>Claim station</button>}</div>
          {selected===s.id&&<form className="ev-fields" onSubmit={e=>{
            e.preventDefault();
            const evidence=new FormData(e.currentTarget).get("evidence");
            state.run(async()=>{await apiRequest("/stations/"+s.id+"/claims",{method:"POST",body:JSON.stringify({evidence})});pick(null)},"Claim submitted for review.");
          }}>
            {source(s.ocm_id)}
            <label>How can we verify you manage this site?<textarea name="evidence" required minLength={15} maxLength={600} placeholder="Business affiliation and a public contact or website. Avoid sensitive details."/></label>
            <button disabled={state.busy} className="ev-btn primary">Submit claim</button>
          </form>}
        </div>)}
      </>}
    </>}
  </section>
}
