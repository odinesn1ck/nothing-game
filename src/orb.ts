import * as T from 'three'
type State={progress:number,activity:number,x:number,y:number}
export function orb(canvas:HTMLCanvasElement){
 const gl=canvas.getContext('webgl2',{alpha:true})
 if(!gl) return fallback(canvas)
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
 const scene=new T.Scene(), camera=new T.Camera()
 const geometry=new T.BufferGeometry()
 const count=innerWidth<600?54000:100000
 const data=Float32Array.from({length:count*3},()=>Math.random())
 geometry.setAttribute('position',new T.BufferAttribute(data,3))
 const u={time:{value:0},heat:{value:0},load:{value:0},end:{value:0},pointer:{value:new T.Vector2()},scale:{value:1}}
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
 vertexShader:`
 uniform float time,heat,load,end,scale;
 uniform vec2 pointer;
 varying float light,hot,seed;
 void main(){
  float a=position.x*6.283185+time*.075,h=position.y*2.-1.,r=position.z;
  seed=r;
  float t=time*.36;
  float band=floor(h*65.)/65.;
  float wave=sin(a*3.+band*5.+t)*.084+cos(a*5.-band*6.-t)*.034;
  float y=mix(band,h,smoothstep(.35,.8,r));
  y+=(1.-y*y)*wave*(1.-load*.6);
  float q=sqrt(max(0.,1.-y*y));
  vec3 p=vec3(q*cos(a),y,q*sin(a));
  float b=.34+.22*sin(t*.4);
  p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;
  float ripples=sin(p.x*6.+p.y*4.+t)+sin(p.z*7.-p.y*5.-t);
  float radius=.965+(.026*ripples+.13*(r-.5))*(1.-.7*load);
  if(r>.93) radius+=pow((r-.93)/.07,3.)*.30;
  vec2 v=p.xy*radius;
  float edge=length(v);
  float force=heat*(.25+.75*exp(-2.*distance(pointer,v)));
  float scatter=fract(r*719.13);
  v+=force*(v-pointer)*(.25+scatter*.62);
  v+=vec2(sin(r*530.),cos(r*760.))*(force*.48+end*end*1.1)*scatter;
  v*=1.+end*(.25+scatter*1.3);
  v.y+=end*end*.8;
  hot=min(1.,heat*1.6);
  light=(.06+.94*smoothstep(.4,.96,edge))*(.25+.75*scatter)*(.68+.32*sin(a*3.+y*4.+t));
  light*=mix(.45,1.,smoothstep(-.4,.4,p.z))*(1.-smoothstep(.15,1.,end));
  float star=step(.987,scatter);
  light*=1.+star*1.9;
  gl_PointSize=max(1.,scale*(1.15+1.9*r+star*3.+heat*1.4));
  gl_Position=vec4(v*.67,0.,1.);
 }`,
 fragmentShader:`
 varying float light,hot,seed;
 void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float glow=exp(-d*d*4.)+.18*exp(-d*d);
  vec3 col=mix(vec3(.32,.85,.77),vec3(.85,1.,.98),seed*.83);
  col=mix(col,vec3(1.,.13,.14),hot);
  col.b+=hot*.58*step(.88,seed);
  gl_FragColor=vec4(col,glow*light*1.35);
 }`})
 const points=new T.Points(geometry,mat)
 points.frustumCulled=false
 scene.add(points)
 let width=0,slow=0,prev=0
 return (s:State,now:number,end:number)=>{
   const w=Math.min(2100,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)))
   if(w!==width){width=w;renderer.setSize(w,w,false);u.scale.value=w/930}
   if(now-prev>36 && ++slow===25) geometry.setDrawRange(0,Math.floor(count*.56))
   prev=now
   u.time.value=now/1000;u.heat.value=s.activity;u.load.value=s.progress/100;u.end.value=end
   u.pointer.value.set(s.x*1.35,s.y*1.35)
   renderer.render(scene,camera)
 }
}
function fallback(canvas:HTMLCanvasElement){
 const c=canvas.getContext('2d')!
 canvas.width=canvas.height=900
 const dots=Array.from({length:4500},()=>[Math.random()*6.28,Math.random()*2-1,Math.random()])
 return (s:State,now:number,end:number)=>{
  c.clearRect(0,0,900,900)
  c.fillStyle=s.activity>.12?'#ff5252':'#baf4e5'
  for(const [a,h,r] of dots){
   const radius=302*(.94+.1*r+s.activity*r+end*r*2)
   const x=Math.cos(a+now*.0001)*Math.sqrt(1-h*h)
   c.globalAlpha=(x*x+h*h)*r*(1-end)
   c.fillRect(450+x*radius,450+h*radius,2,2)
  }
 }
}
