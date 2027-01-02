import {useCallback,useRef,useState} from "react";
import {useFocusEffect} from "expo-router";
import {apiRequest} from "./api";
import {visibleRefresh} from "./visibleRefresh";

export function useData(paths,scope,live=false,background=false){
  const [data,setData]=useState([]);
  const [error,fail]=useState("");
  const [loadError,setLoadError]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,say]=useState("");
  const seq=useRef(0);
  const submitting=useRef(false);
  const [updated,setUpdated]=useState(null);
  async function load(){
    const id=++seq.current;
    try{
      const rows=await Promise.all(paths.map(path=>apiRequest(path)));
      if(seq.current===id){setData(rows);setLoadError("");setUpdated(new Date())}
    }catch(e){if(seq.current===id) setLoadError(e.message)}
  }
  useFocusEffect(useCallback(()=>{
    const stop=visibleRefresh(load,live?5000:15000,background);
    return ()=>{stop();seq.current++};
  },[paths.join(),scope,live,background]));
  async function run(fn,success){
    if(submitting.current)return;
    submitting.current=true;
    setBusy(true);fail("");say("");
    try{
      await fn();
      if(success)say(success);
    }catch(e){fail(e.message)}
    finally{await load();submitting.current=false;setBusy(false)}
  }
  return {data,run,say,busy,updated,error:loadError||error,notice,loading:!data.length&&!loadError,refresh:()=>{fail("");return load()}};
}

