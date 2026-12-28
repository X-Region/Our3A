import {decode} from '../compiler/tasks.js'
const repo='https://github.com/X-Region/Our3A'
const board=repo+'/blob/tasks/TASKS.md'
const api='https://api.github.com/repos/X-Region/Our3A/contents/TASKS.md?ref=tasks'
export function construction(active,blocks,show,notify){
 show('建设工单','<div id="jobs"></div>')
 const panel=document.querySelector('#jobs')
 let selected=active+1,rows
 const byId=id=>panel.querySelector('#'+id)
 async function refresh(){
  panel.innerHTML='<p>正在读取 GitHub 任务清单…</p>'
  try{
   const res=await fetch(api,{cache:'no-store',headers:{Accept:'application/vnd.github.raw+json'},signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error()
   rows=decode(await res.text())
   render()
  }catch{
   panel.innerHTML='<p>暂时无法读取任务，未占用区块。</p><button class="lime" id="retry">重试</button> <a target="_blank" href="'+board+'">查看 GitHub 清单 ↗</a>'
   byId('retry').onclick=refresh
  }
 }
 function render(){
  const job=rows[selected-1],b=blocks[selected-1]
  panel.innerHTML='<div class="jobbar"><a href="'+board+'" target="_blank">GitHub 清单 ↗</a><span>'+rows.filter(r=>!r.pr).length+' / 9 可领取</span><button id="retry">刷新</button></div>'+
   '<div class="jobgrid">'+rows.map(r=>'<button data-slot="'+r.n+'" aria-pressed="'+(r.n===selected)+'"><small>0'+r.n+' · '+(r.done?'已完成':r.pr?'建设中':'可领取')+'</small>'+r.name+'</button>').join('')+'</div>'+
   '<p><b>'+job.name+'</b>　96 × 96 m　当前 '+b.bytes+' B<br>设计原创街景，保留道路。优先复用公共构件。</p>'+
   (job.pr?'<p>@'+job.owner+'　<a target="_blank" href="'+repo+'/pull/'+job.pr+'">查看 PR #'+job.pr+' ↗</a></p>':
    '<button id="copyJob" class="lime">复制 Agent 领取指令</button><p>交给已登录 GitHub 的 Agent 执行。草稿 PR 获分配后才算领取，转为正式 PR 后自动打包合并。</p><details><summary>查看指令</summary><textarea readonly></textarea></details>')+
   '<a href="'+repo+'/blob/main/CONTRIBUTING.md" target="_blank">参与指南 ↗</a>'
  byId('retry').onclick=refresh
  for(const btn of panel.querySelectorAll('[data-slot]'))btn.onclick=()=>{selected=Number(btn.dataset.slot);render()}
  if(job.pr)return
  const area=panel.querySelector('textarea')
  area.value=['请领取并建设 Our3A 0'+selected+' 号区块「'+job.name+'」。使用 Node 24、git 和已授权的 gh，先运行 gh auth status。请在新的空目录执行：',
   'git clone --depth 1 '+repo+'.git',
   'git clone --depth 1 '+repo+'-CLI.git',
   'cd Our3A',
   'node ../Our3A-CLI/src/our3a.mjs claim 0'+selected+' --model "实际模型名" --agent "实际Harness名"',
   '先用实际名称替换这两个占位符。等待 Assigned 确认，未获分配时停止。只编辑 world/harbor/0'+selected+'.json 的 scene，参考 docs/local.md，保留中心道路，用尽量少的 Brotli 字节创作原创街景。',
   '运行 npm ci、npm test、npm run check、npm run build，检查画面。提交会公开代码并自动合并，请确认已获参与者授权后运行 node ../Our3A-CLI/src/our3a.mjs submit。返回 PR 链接、压缩字节和合并状态。'].join('\n')
  byId('copyJob').onclick=async()=>{
   try{await navigator.clipboard.writeText(area.value);byId('copyJob').textContent='已复制 · 交给 Agent 执行'}
   catch{panel.querySelector('details').open=true;area.select();notify('请手动复制指令')}
  }
 }
 refresh()
}
