// MediaPipe indekslari: chap=juft emas (11,13,...), o'ng = chap+1
// p = [proksimal, bo'g'im, distal]; f = ichki burchakdan klinik burchakka; r = me'yoriy harakat diapazoni (daraja)
// m = [burchak ortganda faol mushaklar, burchak kamayganda faol mushaklar]
export const JOINTS = {
  elbow:{n:'Tirsak',p:[11,13,15],f:a=>180-a,r:[0,150],mv:['bukish','yozish'],m:['Biceps brachii, brachialis','Triceps brachii']},
  shoulder:{n:'Yelka',p:[23,11,13],f:a=>a,r:[0,180],mv:["ko'tarish (fleksiya)",'tushirish'],m:['Deltoideus (old), coracobrachialis','Latissimus dorsi, teres major']},
  hip:{n:"Son-chanoq",p:[11,23,25],f:a=>180-a,r:[0,120],mv:['bukish','yozish'],m:['Iliopsoas, rectus femoris','Gluteus maximus, hamstring']},
  knee:{n:'Tizza',p:[23,25,27],f:a=>180-a,r:[0,135],mv:['bukish','yozish'],m:['Hamstring (biceps femoris)','Quadriceps femoris']},
  ankle:{n:'Boldir-panja',p:[25,27,31],f:a=>a-90,r:[-20,50],mv:['plantar fleksiya','dorsifleksiya'],m:['Gastrocnemius, soleus','Tibialis anterior']}
};
export const SIDES=['Chap',"O'ng"];
export function angle3(a,b,c){
  const u=[a.x-b.x,a.y-b.y,a.z-b.z],v=[c.x-b.x,c.y-b.y,c.z-b.z];
  const d=u[0]*v[0]+u[1]*v[1]+u[2]*v[2],m=Math.hypot(...u)*Math.hypot(...v);
  return m?Math.acos(Math.max(-1,Math.min(1,d/m)))*180/Math.PI:0;
}
export const inRange=(v,[lo,hi],tol=5)=>v>=lo-tol&&v<=hi+tol;
