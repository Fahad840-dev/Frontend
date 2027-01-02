import {useEffect,useRef,useState,type ReactNode} from "react";
import {Icon,type SymbolName} from "./Art";

export function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog className="ev ev-dialog" ref={ref} onCancel={close} aria-label={title}
    onClick={e=>{if(e.target===ref.current) close()}}>
    <div className="ev-stack">
      <div className="ev-between"><h2>{title}</h2><button type="button" className="ev-icon" onClick={close} aria-label="Close"><Icon name="close"/></button></div>
      {children}
    </div>
  </dialog>;
}

export function Empty({icon,title,detail}:{icon:SymbolName;title:string;detail:string}){
  return <div className="ev-empty"><span className="ev-tile"><Icon name={icon} size={24}/></span>
    <div><h3>{title}</h3><p>{detail}</p></div></div>;
}
export function Refresh({load}:{load:()=>void}){
  const [working,set]=useState(false);
  return <button className="ev-icon" title="Refresh" aria-label="Refresh" disabled={working} onClick={async()=>{
    set(true); try{await load()}finally{set(false)}
  }}><Icon name="refresh" size={17}/></button>;
}

export function Status({value}:{value:string}){
  const names: Record<string,string> = {bidding:"Matching",offered:"Offer received",assigned:"Assigned",active:"Finding help",dispatched:"Help assigned",resolved:"Completed",en_route:"On the way",in_progress:"In progress",pending:"Waiting",declined:"Declined"};
  return <span className={"ev-status "+value}>{names[value]??value.replaceAll("_"," ")}</span>;
}
