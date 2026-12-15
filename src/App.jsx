import {useRef,useState} from 'react';
import {PoseLandmarker,FilesetResolver} from '@mediapipe/tasks-vision';
import {JOINTS,SIDES,angle3,inRange} from './lib.js';

const WASM='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

export default function App(){
  const vid=useRef(),cv=useRef(),lm=useRef(),raf=useRef(),st=useRef({});
  const [on,setOn]=useState(false),[msg,setMsg]=useState(''),[rows,setRows]=useState([]);
  const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem('op_sessions')||'[]')}catch{return[]}});

  const snap=()=>Object.entries(st.current).map(([k,r])=>{const[j,s]=k.split(':'),J=JOINTS[j];
    const act=Math.abs(r.vel)>0.35?`${J.mv[r.vel>0?0:1]}: ${J.m[r.vel>0?0:1]}`:'statik';
    return{k,j,s:+s,name:J.n,side:SIDES[s],v:r.v,min:r.min,max:r.max,rom:r.max-r.min,goal:J.r[1]-J.r[0],ok:inRange(r.v,J.r),act}});

  const draw=res=>{const v=vid.current,c=cv.current;c.width=v.videoWidth;c.height=v.videoHeight;
    const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
    const L=res.landmarks[0],W=res.worldLandmarks[0];if(!L)return;
    const X=p=>(1-p.x)*c.width,Y=p=>p.y*c.height;
    x.strokeStyle='rgba(148,163,184,.7)';x.lineWidth=3;
    PoseLandmarker.POSE_CONNECTIONS.forEach(({start:a,end:b})=>{if(a<11||b<11)return;x.beginPath();x.moveTo(X(L[a]),Y(L[a]));x.lineTo(X(L[b]),Y(L[b]));x.stroke()});
    Object.entries(JOINTS).forEach(([j,J])=>[0,1].forEach(s=>{
      const i=J.p.map(n=>n+s);if(i.some(n=>(L[n].visibility??1)<0.5))return;
      const a=angle3(W[i[0]],W[i[1]],W[i[2]]),nv=J.f(a),key=j+':'+s,r=st.current[key];
      const rec=r?{...r}:{v:nv,vel:0,min:nv,max:nv};
      const sm=r?.6*r.v+.4*nv:nv;rec.vel=r?.7*r.vel+.3*(sm-r.v):0;rec.v=sm;rec.min=Math.min(rec.min,sm);rec.max=Math.max(rec.max,sm);st.current[key]=rec;
      const px=X(L[i[1]]),py=Y(L[i[1]]),ok=inRange(sm,J.r);
      x.fillStyle=ok?'#22c55e':'#ef4444';x.beginPath();x.arc(px,py,9,0,7);x.fill();
      x.font='bold 15px sans-serif';x.fillStyle='#fff';x.fillText(Math.round(sm)+'°',px+12,py-6);
      if(Math.abs(rec.vel)>0.35){x.font='12px sans-serif';x.fillStyle='#fde047';x.fillText(J.m[rec.vel>0?0:1],px+12,py+10)}
    }));};

  const start=async()=>{try{setMsg('Kamera va model yuklanmoqda...');
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:960,height:540,facingMode:'user'}});
    vid.current.srcObject=stream;await vid.current.play();
    if(!lm.current)lm.current=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(WASM),
      {baseOptions:{modelAssetPath:MODEL,delegate:'GPU'},runningMode:'VIDEO',numPoses:1});
    setOn(true);setMsg('');let n=0;
    const tick=()=>{const v=vid.current;if(v.readyState>=2){draw(lm.current.detectForVideo(v,performance.now()));if(++n%6===0)setRows(snap())}raf.current=requestAnimationFrame(tick)};tick();
  }catch(e){setMsg('Xato: '+e.message)}};
  const stop=()=>{cancelAnimationFrame(raf.current);vid.current.srcObject?.getTracks().forEach(t=>t.stop());setOn(false)};
  const reset=()=>{st.current={};setRows([])};
  const save=()=>{const d=[{t:new Date().toISOString(),data:snap().map(({k,v,min,max,rom})=>({k,v:+v.toFixed(1),min:+min.toFixed(1),max:+max.toFixed(1),rom:+rom.toFixed(1)}))},...saved].slice(0,50);
    setSaved(d);localStorage.setItem('op_sessions',JSON.stringify(d))};
  const exp=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.download='orthoplus-sessions.json';a.click()};
  const asym=Object.keys(JOINTS).map(j=>{const l=rows.find(r=>r.j===j&&r.s===0),o=rows.find(r=>r.j===j&&r.s===1);
    return l&&o&&Math.abs(l.rom-o.rom)>15?`${JOINTS[j].n}: chap/o'ng farqi ${Math.round(Math.abs(l.rom-o.rom))}°`:null}).filter(Boolean);
  const B='px-4 py-2 rounded-lg font-semibold ';
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="text-2xl font-extrabold">ORTHO<span className="text-cyan-400">PLUS</span> · Kamera goniometr</h1>
    <div className="grid lg:grid-cols-2 gap-4 mt-4">
      <div>
        <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
          <video ref={vid} playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100"/>
          <canvas ref={cv} className="absolute inset-0 w-full h-full object-cover"/>
          {!on&&<div className="absolute inset-0 grid place-items-center text-slate-400 p-4 text-center">{msg||"Boshlash uchun kamerani yoqing. To'liq bo'y ko'rinsin, yon tomondan turing."}</div>}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {!on?<button onClick={start} className={B+'bg-cyan-600'}>Kamerani yoqish</button>:<button onClick={stop} className={B+'bg-slate-700'}>To'xtatish</button>}
          <button onClick={reset} className={B+'bg-slate-700'}>Min/max ni tozalash</button>
          <button onClick={save} disabled={!rows.length} className={B+'bg-emerald-600 disabled:opacity-40'}>Seansni saqlash</button>
          <button onClick={exp} disabled={!saved.length} className={B+'bg-indigo-600 disabled:opacity-40'}>JSON ({saved.length})</button>
        </div>
        {asym.length>0&&<div className="mt-3 p-3 rounded-lg bg-amber-900/50 text-amber-200 text-sm"><b>Assimetriya:</b> {asym.join(' · ')}</div>}
        <p className="mt-3 text-xs text-slate-400">Diqqat: bu vosita kamera asosidagi taxminiy o'lchov va ta'lim/monitoring uchun. Mushak faolligi burchak harakati yo'nalishidan taxmin qilinadi (EMG emas). Tashxis qo'yish faqat shifokor vakolatida!</p>
      </div>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead className="text-slate-400 text-left"><tr><th>Bo'g'im</th><th>Hozir</th><th>Min–Max</th><th>ROM</th><th>Faol mushak</th></tr></thead>
        <tbody>{rows.map(r=><tr key={r.k} className="border-t border-slate-800">
          <td className="py-1.5">{r.name} <span className="text-slate-500">({r.side})</span></td>
          <td className={r.ok?'text-emerald-400':'text-rose-400'}>{Math.round(r.v)}°</td>
          <td>{Math.round(r.min)}–{Math.round(r.max)}°</td>
          <td>{Math.min(100,Math.round(r.rom/r.goal*100))}%</td>
          <td className="text-yellow-200">{r.act}</td></tr>)}</tbody></table>
        {!rows.length&&<p className="text-slate-500 mt-3">Hali o'lchov yo'q.</p>}</div>
    </div></div>;
}
