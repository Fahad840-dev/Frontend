import {useEffect,useState} from "react";

export function OfferClock({expires,search=false}:{expires:string;search?:boolean}){
  const deadline=Date.parse(expires);
  const [now,tick]=useState(Date.now);
  useEffect(()=>{
    tick(Date.now());
    const timer=setInterval(()=>{
      const time=Date.now();
      tick(time);
      if(time>=deadline)clearInterval(timer);
    },1000);
    return ()=>clearInterval(timer);
  },[deadline]);
  const seconds=Math.ceil((deadline-now)/1000);
  if(!Number.isFinite(seconds))return null;
  if(seconds<=0)return <small>{search?"Search ended":"Expired"}</small>;
  if(seconds>90)return <small>{search?"Searching until ":"Valid until "}{new Date(deadline).toLocaleString()}</small>;
  return <span className="ev-clock" role="timer">
    {search&&"Searching nearby · "}{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")} left
    <progress aria-label="Time remaining" max={90} value={seconds}/>
  </span>;
}
