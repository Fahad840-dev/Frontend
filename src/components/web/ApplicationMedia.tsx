import {useEffect,useRef,useState} from "react";

export async function readDocument(file:File){
  if(file.size>2*1024*1024)throw Error("Choose a PDF up to 2 MB.");
  if(await file.slice(0,5).text()!=="%PDF-")throw Error("Choose a valid PDF document.");
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error("Could not read this document."));
    reader.readAsDataURL(file.slice(0,file.size,"application/pdf"));
  });
}

export function SupportingDocument({value}:{value:string}){
  if(!value.startsWith("data:application/pdf;base64,"))
    return <img alt="Supporting credential" src={value} style={{maxWidth:"100%",maxHeight:480,objectFit:"contain"}}/>;
  return <a className="ev-link" href={value} download="supporting-document.pdf">Download supporting PDF ({Math.ceil(value.length*0.75/1024)} KB)</a>
}

export function ProfilePhoto({value}:{value:string}){
  return <img width={96} height={96} style={{borderRadius:"50%",objectFit:"cover"}} src={value} alt="Profile photo"/>
}

export type Crop={image:ImageBitmap;zoom:number;x:number;y:number};
const limit=(v:number)=>Math.max(-1,Math.min(1,v));
export function PhotoCrop({crop,update}:{crop:Crop;update:(c:Crop)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{left:number;top:number;x:number;y:number}|null>(null);
  const {image,x,y,zoom}=crop;
  const scale=480*zoom/Math.min(image.width,image.height);
  const width=image.width*scale,height=image.height*scale;
  useEffect(()=>{
    const ctx=canvas.current!.getContext("2d")!;
    ctx.fillStyle="white";ctx.fillRect(0,0,480,480);
    ctx.save();ctx.beginPath();ctx.arc(240,240,240,0,Math.PI*2);ctx.clip();
    ctx.drawImage(image,(480-width)*(1-x)/2,(480-height)*(1-y)/2,width,height);
    ctx.restore();
  },[image,width,height,x,y]);
  return <div className="ev-stack">
    <canvas ref={canvas} data-profile-crop width={480} height={480} aria-label="Profile photo preview"
      style={{borderRadius:"50%",width:"min(100%,220px)",height:"auto",alignSelf:"center",touchAction:"none",cursor:"grab"}}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={left:e.clientX,top:e.clientY,x,y}}}
      onLostPointerCapture={()=>{drag.current=null}}
      onPointerMove={e=>{
        const start=drag.current;if(!start)return;
        const unit=960/e.currentTarget.clientWidth;
        update({...crop,x:width>480?limit(start.x+(e.clientX-start.left)*unit/(width-480)):0,
          y:height>480?limit(start.y+(e.clientY-start.top)*unit/(height-480)):0});
      }}/>
    <small>Drag to center your photo. Zoom in for more room to move.</small>
    {(["zoom","x","y"] as const).map(k=><label key={k}>{{zoom:"Zoom",x:"Horizontal position",y:"Vertical position"}[k]}
      <input type="range" min={k==="zoom"?1:-1} max={k==="zoom"?3:1} step={0.01} value={crop[k]}
        style={{accentColor:"var(--green)",padding:0,minHeight:24}} disabled={k==="x"?width<=480:k==="y"?height<=480:false}
        onChange={e=>update({...crop,[k]:e.target.valueAsNumber})}/>
    </label>)}
    <button className="ev-link" type="button" onClick={()=>update({...crop,x:0,y:0,zoom:1.2})}>Recenter photo</button>
  </div>
}
