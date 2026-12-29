import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {build} from './build.js'
import {shops} from '../components/summer.js'
const output=document.querySelector('output'),select=document.querySelector('select')
async function load(path){
 const res=await fetch('/'+path,{cache:'no-store'})
 if(!res.ok)throw Error('请用 npm run dev 在本机预览')
 return res.json()
}
async function start(){
 const index=await load('districts/index.json.br')
 for(const b of index)select.add(new Option('0'+(b.i+1)+' · '+b.name,b.i+1))
 const n=Number(new URLSearchParams(location.search).get('plot'))
 const b=index[n-1]??index[0]
 select.value=b.i+1
 select.onchange=()=>location.search='?plot='+select.value
 const data=await load(b.path)
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 document.body.append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.2,500)
 scene.background=new T.Color(0xbce3ff)
 const sun=new T.DirectionalLight(0xfff0dc,2)
 sun.position.set(30,80,12)
 scene.add(sun,new T.HemisphereLight(0xffffff,0xb7c7ff,1.85))
 const controls=new OrbitControls(camera,renderer.domElement)
 controls.maxPolarAngle=Math.PI*.49
 controls.minDistance=3;controls.maxDistance=260
 const render=()=>renderer.render(scene,camera)
 controls.addEventListener('change',render)
 const reset=()=>{camera.position.set(94,88,105);controls.target.set(0,12,0);controls.update();render()}
 document.querySelector('button').onclick=reset
 function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
 }
 let seed=77
 const materials=shops(paint,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 const batches=new Map(),cube=new T.BoxGeometry(),diffuse=new T.MeshLambertMaterial()
 function shape(x,y,z,w,h,d,color,mat=diffuse){
  if(!batches.has(mat))batches.set(mat,[])
  batches.get(mat).push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(color)])
 }
 shape(0,-.4,0,96,.8,96,0x778199)
 for(let i=-42;i<=42;i+=6){
  shape(0,.02,i,.16,.04,3,0xffdd55)
  shape(i,.02,0,3,.04,.16,0xffdd55)
 }
 for(const x of [-29,29])for(const z of [-29,29])shape(x,0,z,38,.25,38,0xd6dbee)
 const dx=(b.i%3-1)*96,dz=(Math.floor(b.i/3)-1)*96
 build(data,b.i,{...materials,bright:new T.MeshBasicMaterial(),shape:(x,y,z,...rest)=>shape(x-dx,y,z-dz,...rest)})
 for(const [mat,batch] of batches){
  const mesh=new T.InstancedMesh(cube,mat,batch.length)
  batch.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  scene.add(mesh)
 }
 output.textContent=b.bytes+' B · '+(b.bytes/1024).toFixed(3)+' KiB　/　'+(data.boxes?.length||0)+' 个自定义构件'
 window.onresize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();render()}
 window.onresize();reset()
}
start().catch(e=>output.textContent=e.message)
