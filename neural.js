// Original neural-core display: a rotating network that reacts to whoever is talking
const cv=document.createElement('canvas');cv.id='neural';cv.hidden=true;document.body.append(cv);
const S=170,dpr=Math.min(devicePixelRatio,2),g=cv.getContext('2d');cv.width=cv.height=S*dpr;g.scale(dpr,dpr);
const N=70,nodes=Array.from({length:N},(_,i)=>{ // spread evenly over a sphere
  const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*r,y,Math.sin(a)*r]});
const links=[];
nodes.forEach((a,i)=>nodes.slice(i+1).forEach((b,j)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.56)links.push([i,i+1+j])}));
let level=0,spin=0;
export const neural={mic:0,searching:false,
  frame(live){
    cv.hidden=!live;if(!live)return;
    let voice=0;
    if(live.analyser){const d=new Uint8Array(live.analyser.fftSize);live.analyser.getByteTimeDomainData(d);
      voice=Math.sqrt(d.reduce((s,v)=>s+(v-128)**2,0)/d.length)/40}
    const state=this.searching?'searching':voice>.03?'speaking':this.mic>.03?'listening':live.ready?'ready':'connecting';
    const target=Math.min(1,state==='speaking'?voice:state==='listening'?this.mic*5:this.searching?.5:0);
    level+=(target-level)*.25;spin+=.004+level*.03;
    const colour={speaking:'111,227,255',listening:'255,181,71',searching:'170,140,255'}[state]||'60,150,190';
    const p=nodes.map(([x,y,z],i)=>{const X=x*Math.cos(spin)+z*Math.sin(spin),Z=z*Math.cos(spin)-x*Math.sin(spin);
      const r=S*.34*(1+level*.25*Math.sin(spin*9+i));return [S/2+X*r,S/2-12+y*r,(Z+1)/2]});
    g.clearRect(0,0,S,S);g.lineWidth=.7;
    links.forEach(([a,b],i)=>{g.strokeStyle=`rgba(${colour},${.08+.3*p[a][2]})`;g.beginPath();g.moveTo(p[a][0],p[a][1]);g.lineTo(p[b][0],p[b][1]);g.stroke();
      if(i%9===0){const t=(spin*6+i*.13)%1; // signal travelling along a link
        g.fillStyle=`rgba(${colour},1)`;g.fillRect(p[a][0]+(p[b][0]-p[a][0])*t-1,p[a][1]+(p[b][1]-p[a][1])*t-1,2,2)}});
    for(const [x,y,z] of p){g.fillStyle=`rgba(${colour},${.3+.7*z})`;g.beginPath();g.arc(x,y,1+z*1.6+level,0,7);g.fill()}
    g.fillStyle=`rgb(${colour})`;g.font='11px system-ui';g.textAlign='center';g.fillText(state.toUpperCase(),S/2,S-5);
  }
};
