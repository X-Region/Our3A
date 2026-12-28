// Synthesised effects, unlocked by the first game input. No audio downloads.
export function effects(canvas){
 let muted=localStorage.getItem('our3a-mute')==='1'
 function toggle(){
  muted=!muted
  localStorage.setItem('our3a-mute',muted?'1':'0')
  if(ctx)master.gain.setTargetAtTime(muted?0:.32,ctx.currentTime,.015)
  return muted
 }
 let ctx,noise,motor,level,skid,master
 function start(e){
  if(!window.AudioContext||!canvas.closest('#game').contains(e.target)&&e.type!=='keydown')return
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  ctx=new AudioContext()
  master=ctx.createGain();master.gain.value=muted?0:.32;master.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  motor=ctx.createOscillator();motor.type='triangle'
  level=ctx.createGain();level.gain.value=0;motor.connect(level).connect(master);motor.start()
  const source=ctx.createBufferSource();source.buffer=noise;source.loop=true
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1350
  skid=ctx.createGain();skid.gain.value=0;source.connect(filter).connect(skid).connect(master);source.start()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)engine(null)})
 window.addEventListener('keydown',start)
 window.addEventListener('pointerdown',start)
 function engine(s,gas){
  if(!ctx)return
  if(document.hidden)s=null
  const t=ctx.currentTime
  motor.frequency.setTargetAtTime(s?44+Math.min(65,s.speed*4)+s.speed%10*6:44,t,.075)
  level.gain.setTargetAtTime(s?(gas?.19:Math.min(.1,s.speed*.008)):0,t,.06)
  skid.gain.setTargetAtTime(s?Math.min(.36,Math.max(0,Math.abs(s.slip)-1.25)*.13):0,t,.04)
 }
 function burst(freq,volume,duration,delay=0){
  if(!ctx)return
  const t=ctx.currentTime+delay
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  src.buffer=noise;filter.frequency.value=freq
  gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.connect(filter).connect(gain).connect(master);src.start(t);src.stop(t+duration)
 }
 return {toggle,engine,crash:()=>burst(420,2,.55),shot(hit){
  burst(7200,.86,.125);burst(350,3,.48);burst(1400,.23,.29,.068)
  if(hit)burst(9500,.52,.065,.105)
 },reload:()=>burst(3200,.44,.105)}
}
