import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {district,checkSubmission,verifyTree} from '../../compiler/contribution.js'

const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH))
const {GITHUB_REPOSITORY:repo,GH_TOKEN:token}=process.env
async function api(path,method='GET',data){
 const res=await fetch('https://api.github.com/repos/'+repo+'/'+path,{
  method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(20000)
 })
 const body=await res.json()
 if(!res.ok)throw Error(method+' '+path+' '+res.status+' '+body.message)
 return body
}
const comment=(n,body)=>api('issues/'+n+'/comments','POST',{body})
function output(k,v){appendFileSync(process.env.GITHUB_OUTPUT,k+'='+v+'\n')}
async function submission(final){
 const {ticket,n,login,pr:number,sha:expected}=event.client_payload
 if(!Number.isSafeInteger(number)||!Number.isInteger(n)||!/^[0-9a-f-]{36}$/.test(ticket))throw Error('Invalid dispatch')
 const pr=await api('pulls/'+number)
 if(pr.state!=='open'||pr.draft||pr.base.ref!=='main'||pr.head.sha!==expected||
    pr.user.login!==login||pr.body?.trim()!=='Our3A task '+ticket)throw Error('Task identity or PR version changed')
 const path=district(n),sha=pr.head.sha
 const base=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
 if(pr.user.type!=='User'||pr.changed_files!==1||(await api('commits/main')).sha!==base)
  throw Error('Expected one district and current PR base. Refresh from main.')
 if(final){
  if(pr.draft||String(n)!==process.env.TICKET||sha!==process.env.CHECKED_SHA)throw Error('PR changed during validation')
  const result=await api('pulls/'+pr.number+'/merge','PUT',{sha,merge_method:'squash',
    commit_title:'Build Harbor 0'+n+' by '+pr.user.login+' (#'+pr.number+')',commit_message:'Our3A Harbor 0'+n})
  if(!result.merged)throw Error('Merge refused')
  await comment(pr.number,'已合并 '+result.sha+' · Brotli '+process.env.BYTES+' B（原 '+process.env.PREVIOUS+' B）。[构建产物](https://github.com/'+repo+'/actions/runs/'+process.env.GITHUB_RUN_ID+')')
  return
 }
 const comparison=await api('compare/'+base+'...'+sha+'?per_page=1')
 let old=comparison.merge_base_commit.commit.tree.sha
 let next=(await api('git/commits/'+sha)).tree.sha
 const parts=path.split('/')
 // Compare each full, non-recursive tree, including modes and deletions. Never check out the PR.
 for(const part of parts){
  const [before,after]=await Promise.all([old,next].map(hash=>api('git/trees/'+hash)))
  next=verifyTree(before,after,part,part===parts.at(-1))
  old=before.tree.find(e=>e.path===part).sha
 }
 if(execFileSync('git',['rev-parse','HEAD:'+path],{encoding:'utf8'}).trim()!==old)throw Error('Stale district. Update from main.')
 const blob=await api('git/blobs/'+next)
 if(blob.encoding!=='base64')throw Error('Expected binary-safe blob')
 const raw=new TextDecoder('utf8',{fatal:true}).decode(Buffer.from(blob.content,'base64'))
 const {bytes,previous}=checkSubmission(n,pr.user.login,JSON.parse(readFileSync(path)),raw)
 writeFileSync(path,raw)
 output('ticket',n);output('sha',sha);output('bytes',bytes);output('previous',previous)
 appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Harbor 0'+n+' · '+previous+' → '+bytes+' B · '+(bytes/1024).toFixed(4)+' KiB\n')
}
await submission(process.argv[2]==='merge')
