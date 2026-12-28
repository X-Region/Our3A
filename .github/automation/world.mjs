import {decode,encode,reserve} from '../../compiler/tasks.js'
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
 const run=event.workflow_run
 if(run&&run.event!=='pull_request')return
 let number=event.issue?.number||run?.pull_requests?.[0]?.number
 if(!number&&run){
  const prs=await api('commits/'+run.head_sha+'/pulls')
  const matching=prs.filter(p=>p.head.sha===run.head_sha&&p.base.ref==='main'&&p.base.repo.full_name===repo)
  if(matching.length!==1)return
  number=matching[0].number
 }
 if(!Number.isSafeInteger(number))throw Error('Missing PR')
 const pr=await api('pulls/'+number)
 if(event.comment&&event.comment.user.id!==pr.user.id)return
 if(run&&pr.head.sha!==run.head_sha)return
 const md=await api('contents/TASKS.md?ref=tasks')
 const rows=decode(Buffer.from(md.content,'base64').toString())
 const existing=rows.find(r=>r.pr===pr.number)
 const save=()=>api('contents/TASKS.md','PUT',{sha:md.sha,branch:'tasks',
  message:'Update construction board for PR #'+pr.number,content:Buffer.from(encode(rows)).toString('base64')})
 if(pr.state==='closed'){
  if(existing&&!existing.done){
   if(pr.merged)existing.done=true
   else Object.assign(existing,{owner:'',pr:0})
   await save()
  }
  if(final)throw Error('PR closed during validation')
  return
 }
 const match=/^Our3A Harbor 0([1-9])$/.exec((pr.body||'').trim())
 if(pr.base.ref!=='main'||!match){
  if(final)throw Error('PR changed during build')
  return
 }
 const n=Number(match[1]),path=district(n),sha=pr.head.sha
 const base=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
 if(pr.user.type!=='User'||pr.changed_files!==1||(await api('commits/main')).sha!==base)
  throw Error('Expected one district and current PR base. Refresh from main.')
 if(!pr.draft&&(!existing||existing.done||existing.n!==n||existing.owner!==pr.user.login))
  throw Error('Open a draft and wait for the board to assign it before marking ready')
 if(final){
  if(pr.draft||String(n)!==process.env.TICKET||sha!==process.env.CHECKED_SHA)throw Error('PR changed during validation')
  const result=await api('pulls/'+pr.number+'/merge','PUT',{sha,merge_method:'squash',
    commit_title:'Build Harbor 0'+n+' by '+pr.user.login+' (#'+pr.number+')',commit_message:'Our3A Harbor 0'+n})
  if(!result.merged)throw Error('Merge refused')
  existing.done=true
  await save()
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
 const {bytes,previous}=checkSubmission(n,pr.user.login,JSON.parse(readFileSync(path)),raw,pr.draft)
 if(pr.draft){
  reserve(rows,n,pr.user.login,pr.number)
  if(!existing){
   await save()
   await comment(pr.number,'已分配 Harbor 0'+n+' 给 @'+pr.user.login+'。建模完成后将草稿转为 Ready for review，系统将自动验证、打包和合并。')
  }
  return
 }
 writeFileSync(path,raw)
 output('ticket',n);output('sha',sha);output('bytes',bytes);output('previous',previous)
 appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Harbor 0'+n+' · '+previous+' → '+bytes+' B · '+(bytes/1024).toFixed(4)+' KiB\n')
}
await submission(process.argv[2]==='merge')
