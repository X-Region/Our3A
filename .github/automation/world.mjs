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
// First-time forks may require approval for branch workflows. Independently
// discover matching PRs on trusted main without executing fork workflows.
async function discover(){
 const res=await fetch('https://our3a.tech/api/tasks',{signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error('Work order service unavailable')
 const jobs=await res.json()
 for(const job of jobs.filter(j=>j.state==='building')){
  const pr=await api('pulls/'+job.pr)
  if(pr.state==='closed'||(!pr.draft&&pr.head.sha!==job.sha&&pr.body?.trim()==='Our3A task '+job.id))return job.pr
 }
 const active=jobs.filter(j=>j.state==='claimed')
 if(!active.length)return
 const prs=await api('pulls?state=open&base=main&per_page=100')
 return prs.find(pr=>!pr.draft&&active.some(j=>j.owner===pr.user.login&&pr.body?.trim()==='Our3A task '+j.id))?.number
}
async function submission(final){
 const run=event.workflow_run
 let number=Number(event.inputs?.pr||run?.pull_requests?.[0]?.number)
 if(process.env.GITHUB_EVENT_NAME==='schedule'){
  number=final?Number(process.env.SCHEDULED_PR):await discover()
  if(!number)return
  if(!final)appendFileSync(process.env.GITHUB_ENV,'SCHEDULED_PR='+number+'\n')
 }
 if(!number&&run){
  // Fork runs may omit pull_requests. Resolve the PR via GitHub, never via an artifact.
  const candidates=(await api('commits/'+run.head_sha+'/pulls')).filter(p=>
   p.base.repo.full_name===repo&&p.base.ref==='main'&&p.head.sha===run.head_sha&&p.head.repo?.id===run.head_repository?.id&&p.head.ref===run.head_branch)
  if(candidates.length!==1)return
  number=candidates[0].number
 }
 if(!Number.isSafeInteger(number)||number<1)throw Error('Invalid PR')
 const pr=await api('pulls/'+number)
 if(pr.base.repo.full_name!==repo||pr.base.ref!=='main'||pr.user.type!=='User')return
 const ticket=pr.body?.trim().match(/^Our3A task ([0-9a-f-]{36})$/)?.[1]
 const login=pr.user.login,expected=run?.head_sha??pr.head.sha
 if(!ticket||pr.head.sha!==expected)return
 async function report(phase,merged,bytes){
  const response=await fetch('https://our3a.tech/api/tasks/event',{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OUR3A_ACTION_KEY},
   body:JSON.stringify({phase,id:ticket,owner:login,pr:number,sha:expected,merged,bytes}),
   signal:AbortSignal.timeout(15000)
  })
  if(!response.ok)throw Error('Work order rejected: '+response.status)
  return (await response.json()).n
 }
 if(pr.state==='closed'){
  if(!pr.merged)await report('closed')
  else{
   const jobs=await fetch('https://our3a.tech/api/tasks').then(r=>r.json())
   const job=jobs.find(r=>r.id===ticket)
   if(job?.state==='building'){
    const file=await api('contents/'+district(job.n)+'?ref='+pr.merge_commit_sha)
    const {compile}=await import('../../compiler/chunks.js')
    await report('closed',pr.merge_commit_sha,compile(JSON.parse(Buffer.from(file.content,'base64')).scene).length)
   }
  }
  return
 }
 if(pr.draft)return
 const n=await report('building')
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
  await report('closed',result.sha,Number(process.env.BYTES))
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
