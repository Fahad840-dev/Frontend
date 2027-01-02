import {useId,type InputHTMLAttributes} from "react";
import {cities} from "./Geo";
import {VEHICLE_ASSETS} from "@/lib/api";

export const cityNames=[...Object.keys(cities),"Gujranwala","Sialkot","Bahawalpur","Hyderabad","Sukkur","Abbottabad","Sargodha","Gujrat","Sheikhupura","Sahiwal","Murree","Gilgit","Muzaffarabad"].sort();
export const models=[...new Set(Object.values(VEHICLE_ASSETS).map(v=>v.label.split(" (")[0]))];
export const phoneProps={
  type:"tel",autoComplete:"tel",maxLength:25,placeholder:"+92 300 1234567",
  pattern:"\\s*\\+?(?:[ \\(\\)\\-]*[0-9]){7,15}[ \\(\\)\\-]*",
  title:"Enter 7 to 15 digits, with an optional + at the start"
};
type Props=InputHTMLAttributes<HTMLInputElement>&{options?:string[]};
export function Suggestions({options=cityNames,...props}:Props){
  const id=useId();
  return <><input list={id} {...props}/><datalist id={id}>
    {options.map(option=><option key={option} value={option}/>)}
  </datalist></>;
}
export function CityInput(props:Props){
  return <Suggestions required minLength={2} maxLength={100} autoComplete="address-level2"
    placeholder="Choose or enter a city" {...props}/>;
}
