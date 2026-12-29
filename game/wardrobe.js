import {bindGeometry,rig} from './rig.js'
import * as T from 'three'

async function load(response){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{
  if(!/^(blob:|data:)/.test(url))throw Error('External dependency')
  return url
 })
 const data=await response.arrayBuffer()
 if(new DataView(data).getUint32(0,true)!==0x46546c67)throw Error('GLB required')
 const loader=new GLTFLoader(manager)
 const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
 loader.setMeshoptDecoder(MeshoptDecoder)
 const {scene,asset}=await loader.parseAsync(data,'')
 const box=new T.Box3().setFromObject(scene,true)
 const center=box.getCenter(new T.Vector3())
 const height=box.max.y-box.min.y
 if(!Number.isFinite(height)||height<=0)throw Error('Invalid bounds')
 const root=new T.Group(),offset=new T.Group()
 root.add(offset);offset.add(scene)
 root.scale.setScalar(1.96/height)
 root.rotation.y=Math.PI
 offset.position.set(-center.x,-box.min.y,-center.z)
 root.userData.mask=asset.extras?.rigMaskV1
 return root
}
const catalogue={deepseek:'DeepSeek · 鲸鱼女仆',chatgpt:'GPT · 白龙娘',claude:'Claude · 橙发大小姐',qwen:'千问 · 蓝扇少女',gemini:'Gemini · 星瞳猫娘',grok:'Grok · 月冠少女'}
const valid=id=>Object.hasOwn(catalogue,id)
const cache=new Map()
export function template(id){
 if(!valid(id))throw Error("Unknown character")
 if(!cache.has(id))cache.set(id,fetch('/avatars/'+id+'.glb?v=1',{signal:AbortSignal.timeout(20000)}).then(async res=>{
  if(!res.ok)throw Error('missing avatar')
  const root=await load(res)
  root.rotation.y-=Math.PI/2
  root.updateMatrixWorld(true)
  let asset
  root.traverse(o=>{
   if(!o.isMesh)return
   const map=o.material.map
   o.material=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.23})
   asset=bindGeometry(o,id,root.userData.mask)
  })
  return asset
 }).catch(err=>{cache.delete(id);throw err}))
 return cache.get(id)
}
export const skinIds=Object.keys(catalogue)
export function slot(actor){
 const base=actor.root.children.filter(o=>o!==actor.health&&o!==actor.flash)
 for(const o of base)o.visible=false
 const shadow=new T.Mesh(new T.CircleGeometry(.36,24),new T.MeshBasicMaterial({color:0x211c41,transparent:true,opacity:.32,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.042;actor.root.add(shadow)
 let view,wanted,seq=0
 function replace(root){
  view?.root.removeFromParent();view?.dispose()

  for(const o of base)o.visible=false
  view=root;actor.root.add(view.root)
 }
 return {
  async set(id){
   const ticket=++seq
   wanted=id
   try{
    const asset=await template(id)
    if(ticket!==seq)return false
    replace(rig(asset))
    return true
   }catch(e){if(ticket===seq){wanted=null;if(!view)for(const o of base)o.visible=true}throw e}
  },
  dispose(){
   seq++;view?.root.removeFromParent();view?.dispose()
   actor.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  },
  get ready(){return !!view},
  get wanted(){return wanted},
  update(dt,state={}){
   if(!view)return
   shadow.visible=!state.seat
   shadow.position.y=.042-actor.root.position.y
   view.pose(dt,state)
   actor.flash.visible=false
   if(state.fire){
    view.muzzle.getWorldPosition(actor.muzzle??=new T.Vector3())
   }
  }
 }
}
export function wardrobe(hero,bot,notify,world){
 const player=slot(hero),target=slot(bot)
 const key='our3a-local-skin'
 const saved=world?.savedSkin??localStorage.getItem(key)
 let current=valid(saved)?saved:'deepseek',phase=0
 if(world)world.restoreSkin=id=>{
  if(!valid(id)||current===id)return
  current=id
  if(player.wanted)apply(player,current)
 }
 function apply(slot,id){
  if(slot.wanted===id)return
  slot.set(id).catch(()=>notify('角色加载失败，按 K 重试'))
 }
 function prepare(){if(!player.wanted)apply(player,current)}
 function start(){
  if(!player.wanted)apply(player,current)
  if(!player.ready)notify("正在加载角色…")
  apply(target,'deepseek')
 }

 function open(show,modal){
  show('选择角色','<div class="roster">'+Object.entries(catalogue).map(([id,label],i)=>
   '<button id="use'+i+'" data-skin="'+id+'" class="'+(current===id?'chosen':'')+'"><img src="/avatars/'+id+'.webp"><span>'+label+'</span></button>').join('')+
   '</div><p id="fitStatus">F 下车查看 · 登录后同步角色外观</p><button class="lime" id="original">恢复默认角色</button><p style="font-size:12px">上善无形 · ZipZipPipe · AI Girls 3D / Tripo<br>减面、贴图缩放与骨骼适配 · <a href="/avatars/NOTICE.md" target="_blank">署名与许可 ↗</a></p>')
  const status=modal.querySelector('#fitStatus')
  async function choose(id){
   status.textContent='正在加载…'
   try{
    if(!await player.set(id))return
    current=id
    localStorage.setItem(key,id)
    if(status.isConnected)modal.close()
    notify(catalogue[id]+' · 已选择')
   }catch{status.textContent='角色加载失败，请重试。'}
  }
  for(const btn of modal.querySelectorAll('[data-skin]'))btn.onclick=()=>choose(btn.dataset.skin)
  modal.querySelector('#original').onclick=()=>choose('deepseek')
 }
 return {open,start,prepare,get ready(){return player.ready},get current(){return valid(current)?current:'deepseek'},step(dt,state,botState){
  if(player.ready)document.body.dataset.avatar=current
  player.update(dt,state)
  if(bot.root.visible)target.update(dt,botState)

 }}
}

