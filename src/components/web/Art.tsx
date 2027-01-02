import { Image } from "react-native";
import { VEHICLE_ASSETS, type ImageKey } from "@/lib/api";

const paths = {
  home:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  car:"M3 10l2-5h14l2 5 1 2v7h-3v-2H5v2H2v-7l1-2Zm0 0h18M6 14h2m8 0h2",
  wrench:"M14 4a6 6 0 0 0-2.5 6.5L3 19l2 2 8.5-8.5A6 6 0 0 0 21 6l-4 4-3-3 4-4a6 6 0 0 0-4 1Z",
  road:"M5 17v-5a7 7 0 0 1 14 0v5M3 17h18v4H3zM12 1v1M3 4l1.5 1.5M21 4l-1.5 1.5M1 11h1M22 11h1M9 12a3 3 0 0 1 3-3",
  charge:"M3 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M1 21h16M10 7l-3 5h4l-3 5M15 11h1q2 0 2 2v3a2 2 0 0 0 4 0V7l-3-3",
  bell:"M4 17h16l-2-4V9a6 6 0 0 0-12 0v4l-2 4Zm6 3q2 3 4 0M12 2v1",
  plus:"M12 5v14M5 12h14", arrow:"M4 12h16m-6-6 6 6-6 6", next:"m9 5 7 7-7 7",
  pin:"M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM9.5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Z",
  logout:"M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  close:"M6 6l12 12M18 6 6 18", menu:"M3 6h18M3 12h18M3 18h18",
  user:"M4 21a8 8 0 0 1 16 0M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z",
  battery:"M2 6h17v12H2zM22 10v4M6 10v4m4-4v4m4-4v4",
  speed:"M3 17a10 10 0 1 1 18 0M10 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm4-2 4-5",
  check:"m5 12 4 4 10-10", calendar:"M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5h2",
  clock:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm9-5v5l3 2",
  exit:"M14 3h7v7M21 3 10 14M10 5H4v15h15v-6",
  refresh:"M20 11a8 8 0 1 0-2 7M20 5v6h-6",
  gps:"M12 1v4m0 14v4M1 12h4m14 0h4M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0ZM11 12h2",
  phone:"M6 2h12v20H6zM11 18h2", mail:"M3 5h18v14H3zM3 6l9 7 9-7",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  trash:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  list:"M5 4h14v17H5zM9 3h6v3H9zM9 11h6m-6 5h4",
  globe:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm0 0h18M12 3q-8 9 0 18 8-9 0-18",
};
export type SymbolName = keyof typeof paths;
export function Icon({name,size=20}:{name:SymbolName;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]}/></svg>;
}
export function Brand(){
  return <span className="ev-brand"><svg width="39" height="39" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="13" fill="#00c389"/>
    <path d="M23 5 9 23h10l-2 12 15-19H21Z" fill="#0f172a" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round"/>
  </svg>EV<span>Care</span></span>;
}

export function VehicleImage({model,photo}:{model:ImageKey;photo?:string|null}){
  return <Image style={{height:"100%",width:"100%"}} resizeMode="contain" source={photo?{uri:photo}:VEHICLE_ASSETS[model].source}/>;
}

// A single mountain pass illustration, cropped for the garage and sign-in layouts.
export function Landscape({model="byd-atto-3",photo}:{model?:ImageKey;photo?:string|null}){
  return <div className="ev-art" aria-hidden="true">
    <svg viewBox="0 0 900 460" width="100%" height="100%" fill="none">
      <circle cx="582" cy="158" r="110" fill="white" opacity=".86"/>
      <path fill="#fff" opacity=".68" d="M90 153q6-13 52-13c12-31 75-33 96-5q58-5 78 18ZM649 97q9-15 47-15c14-32 75-23 82 2q32 0 42 13Z"/>
      <path d="m282 83q10-3 16 6 4-11 16-12m6-22q8-2 12 5 4-8 12-8m-87 45q6-2 11 4 1-6 10-8" stroke="#047857" strokeWidth="2.5" strokeLinecap="round"/>
      <path fill="#047857" opacity=".12" d="M0 203 98 172l35 13 59-31 42 12L344 99l28 14 36-22 59 60 30-4 90 55 105-65 59-20 82 62 67-20v170H0Z"/>
      <path fill="white" opacity=".54" d="m264 148 80-49 28 14 36-22 59 60-55-32-6 15-21-6-15 11-26-24-23 18 6-14Z"/>
      <path fill="#00c389" opacity=".27" d="M0 135 92 193l57 7 79 31 128-53 97 29 111-21 94-44 57 20 122-76 63 26v220H0Z"/>
      <path fill="#047857" opacity=".32" d="M0 155q163 84 262 78t182 5q126 15 278-67l46 5 132-59v213H0Z"/>
      <path fill="#dff7ee" d="M0 264h900v72H0z"/>
      <path d="M300 281h380m-436 9h180m58 4h250" stroke="white" strokeWidth="3"/>
      {[0,1].map(i=><g key={i} fill={i?"#065f46":"#047857"} opacity={i ? .95 : .55}>
        {Array.from({length:73},(_,n)=>{
          const x=n*13-10+i*6;
          const height=(Math.abs(x-406)/410)**2*(i?150:112)+12+(n*47%29);
          return <path key={n} transform={`translate(${x} ${i?341:302}) scale(${height/100})`} d="M0-100-14-65h6l-13 28h9L-28 0h56L13-37h8L8-65h6Z"/>;
        })}
        <path d={i?"M0 302q240 62 550 22t350-35v94H0Z":"M0 257q275 55 483 39t417-60v100H0Z"}/>
      </g>)}
      <path fill="#dff7ee" d="M0 363q331-23 900-6v103H0Z"/>
      <path d="M0 385q335-30 900-9v84H0Z" fill="#047857" opacity=".18"/>
      <path d="m86 437 93-4m99-3 137-3m127-1h166m138 3 54 1" stroke="white" strokeWidth="5"/>
      <ellipse cx="474" cy="388" rx="302" ry="15" fill="#0f172a" opacity=".12"/>
      <g transform="translate(145 215)">
        <path stroke="#0f172a" strokeWidth="6" d="M64 61c66-35-10 110 37 107s9-86 78-70"/>
        <path fill="#334155" d="M-6 170h89v9H-6zM25 0h40q10 0 10 10v160H25Z"/>
        <rect width="61" height="171" rx="9" fill="#f3faf7"/>
        <rect x="7" y="10" width="47" height="57" rx="5" fill="#0f172a"/>
        <path d="M34 18 17 42h12l-3 17 17-25H31Z" fill="#00c389"/>
        <path d="M0 87h61v76q0 8-8 8H8q-8 0-8-8Z" fill="#00c389"/>
        <path d="M0 158h61v13H0Z" fill="#047857"/>
      </g>
    </svg>
    <div className="ev-car"><VehicleImage model={model} photo={photo}/></div>
  </div>;
}
