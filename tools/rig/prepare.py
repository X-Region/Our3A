"""Bake optional sleeve/garment labels into the local compressed GLBs."""
from pathlib import Path
import base64,json,struct,tempfile,subprocess
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import maximum_flow,breadth_first_order

def prepare(path):
    a,idx,profile=json.loads(path.read_text())
    sh,sx,ex,ey,wx,wy,wz,hip,fz,dress,z0,bias=profile
    points,j=np.unique(a,axis=0,return_inverse=True)
    tri=j[np.array(idx)].reshape(-1,3)
    name=path.stem
    n=len(points)
    x,y,z=points.T
    x=abs(x)
    u,v=tri.ravel(),np.roll(tri,1,axis=1).ravel()
    def segment(score,penalty):
        # Penalize boundaries across connected triangles, especially in dense hand regions.
        src=n;dst=n+1
        ids=np.arange(n)
        edges=np.r_[u,v,ids,ids*0+src]
        to=np.r_[v,u,ids*0+dst,ids]
        cap=np.r_[penalty,penalty,np.maximum(0,-score),np.maximum(0,score)]
        graph=coo_matrix((np.rint(cap*100).astype(np.int32),(edges,to)),shape=(n+2,n+2)).tocsr()
        rem=graph-maximum_flow(graph,src,dst).flow
        rem.eliminate_zeros()
        reach=breadth_first_order(rem,src,return_predecessors=False)
        return np.isin(ids,reach)
    def interp(*vs):return np.interp(y,[wy-.10,wy,ey,sh],vs)
    dx=x-interp(wx+.065,wx,ex,sx)
    dz=z-interp(wz,wz,z0+.01,z0)
    r=np.hypot(dx,dz)
    width={'deepseek':.085,'claude':.114,'chatgpt':.098,'gemini':.099,'qwen':.122,'grok':.101}.get(name,.095)
    cost=np.minimum.reduce([(width-r)*17,(x-.11)*20,(sh+.035-y)*17,(y-wy+.155)*16])
    cost=np.clip(cost,-1.8,1.5)
    if name in ('qwen','gemini','chatgpt','deepseek'):
        center=np.interp(y,[wy,ey,sh],[wz,z0,z0])
        if name=='chatgpt':center-=.018
        if name=='qwen':center-=.018
        # Make the whole limb a positive seed even where clothing joins the torso.
        radius=np.hypot(dx,z-center)
        force=(radius<.092)&(x>.15)&(y>wy-.12)&(y<sh-.06)
        cost[force]+=5
        cost[(x<.139)|(z-center>.14)|(y<wy-.165)]-=3
    arm=segment(cost,np.where(y[u]<sh-.16,1.4 if name in ("chatgpt","qwen","gemini") else 3.5,1.05))
    leg=np.zeros(n,dtype=bool)
    if dress>.3:
        # Separate exposed shoes from the lower border of the gown.
        height={'chatgpt':.86,'claude':.26,'deepseek':.26,'qwen':.29}.get(name,.27)
        leg=segment(np.minimum.reduce([(.144-x)*23,(height-y)*15,(.123-abs(z-fz))*19]),np.full(len(u),3.))
    labels=np.r_[arm[j],leg[j]]
    file=Path('public/avatars')/(name+'.glb')
    buf=file.read_bytes()
    length=struct.unpack_from('<I',buf,12)[0]
    meta=json.loads(buf[20:20+length])
    meta['asset']['extras']['rigMaskV1']=base64.b64encode(np.packbits(labels,bitorder='little')).decode()
    body=json.dumps(meta,separators=(',',':')).encode()
    body+=b' '*(-len(body)%4)
    new=struct.pack('<4sIIII',b'glTF',2,len(buf)+len(body)-length,len(body),0x4e4f534a)+body+buf[20+length:]
    print(name,arm.sum(),leg.sum(),len(new))
    file.write_bytes(new)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['node','tools/rig/extract.mjs',tmp],check=True)
    for path in Path(tmp).glob('*.json'):prepare(path)

