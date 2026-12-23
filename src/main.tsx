import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {install} from './input'
import {orb} from './orb'
import './style.css'

const replies=['Ускорение успешно замедлило загрузку','Ваш энтузиазм мешает процессу','Пожалуйста, не помогайте','Мы справлялись без вас']

function Game(){
 const [muted,mute]=useState(false)
 const [phase,setPhase]=useState('play')
 const [label,setLabel]=useState('')
 const [alert,warn]=useState(false)
 const canvas=useRef<HTMLCanvasElement>(null)
 const boost=useRef(()=>{})
 const toggle=useRef(()=>{})
 const replay=()=>location.reload()
 useEffect(()=>{
  const draw=orb(canvas.current!)
  const s={progress:0,activity:0,x:0,y:0,last:performance.now(),muted:false,done:false}
  const input=install(s)
  let reply=0, replyUntil=0
  boost.current=()=>{
   if(s.done) return
   input.boost()
   setLabel(replies[reply++ % replies.length])
   replyUntil=performance.now()+2200
  }
  toggle.current=()=>{input.toggle();mute(s.muted)}
  const get=(id:string)=>document.getElementById(id)!
  let prev=s.last,finish=0,id=0
  function frame(now:number){
   input.tick((now-prev)/1000)
   prev=now
   if(!s.done && s.progress>=100){s.done=true;finish=now;setPhase('end');input.dispose()}
   const elapsed=s.done?(now-finish)/1000:0
   if(elapsed<1.9) draw(s,now,Math.min(1,elapsed/1.8))
   if(elapsed>6){setPhase('empty');return}
   if(elapsed>=1.9) setPhase('success')
   const p=s.progress, idle=(now-s.last)/1000
   const active=s.activity>.04
   warn(active)
   get('amount').textContent=p.toFixed(2).replace('.',',')
   get('arc').style.strokeDashoffset=String(100-p)
   get('tip').style.transform='rotate('+p*3.6+'deg)'
   get('game').style.setProperty('--quiet',String(Math.max(.12,Math.min(1,1-(idle-7)/10))))
   if(now>=replyUntil) setLabel(active?'Обнаружена избыточная активность':idle<3 && s.activity>0?'Ваше участие не требуется':p>85?'Почти ничего':p>60?'Пустота обретает форму':p>32?'Продолжайте в том же духе':'Ничего не происходит. Всё идёт по плану')
   id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
  return ()=>{cancelAnimationFrame(id);input.dispose()}
 },[])
 return <main id="game" className={phase+(alert?' alert':'')} onPointerDown={phase==='empty'?replay:undefined}>
  <header><strong><svg viewBox="0 0 32 32">{[0,45,90,135].map(a=><ellipse key={a} cx="16" cy="16" rx="8" ry="15" transform={'rotate('+a+' 16 16)'}/>)}</svg>НИЧЕГО</strong>
  <span><i/>{alert?'Возмущение':'Стабильно'}</span></header>
  <section>
   <canvas ref={canvas}/>
   <div className="dial">
    <svg viewBox="0 0 500 500">
     {Array.from({length:120},(_,i)=><path key={i} d={i%10?'M250 6v3':'M250 1v9'} opacity={i%10?.24:.65} transform={'rotate('+i*3+' 250 250)'}/>)}
     <circle cx="250" cy="250" r="232" opacity=".23"/>
     <circle id="arc" cx="250" cy="250" r="232" pathLength="100" strokeDasharray="100" strokeDashoffset="100" transform="rotate(-90 250 250)"/>
     <circle id="tip" cx="250" cy="18" r="3.1"/>
    </svg>
    <div className="reading"><div><b id="amount">0,00</b><em>%</em></div>Загрузка пустоты</div>
   </div>
   <div className="feedback">
    <p key={label}>{label}</p>
    {phase==='play'&&<button className="boost" onClick={()=>boost.current()}>Ускорить загрузку</button>}
   </div>
  </section>
  <footer>
   <button aria-pressed={!muted} aria-label={muted?'Включить звук':'Выключить звук'} onClick={()=>toggle.current()}>
    <svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d={muted?'M16 10l5 5m0-5-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12'}/></svg>
   </button>
   <small>Ничего. Именно то, чего вы ждали.</small>
   <button aria-label="Начать заново" title="Начать заново" onClick={replay}><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button>
  </footer>
  {phase==='success'&&<article>Ничего успешно загружено<button onClick={replay}>Начать заново</button></article>}
  {phase==='empty'&&<button className="blank" aria-label="Начать заново" onClick={replay}/>}
 </main>
}
createRoot(document.getElementById('root')!).render(<Game/>)
