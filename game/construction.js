const repo='https://github.com/X-Region/Our3A'
const labels={open:'可领取',claimed:'建设中',building:'PR 验证中',done:'已完成'}
async function tasks(path='',body){
 const res=await fetch('/api/tasks'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)})
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 return result
}
export function construction(active,blocks,updateCredits,avatar){
 const panel=document.querySelector('#jobs')
 const requested=Number(new URLSearchParams(location.search).get('plot')||sessionStorage.getItem('our3a-plot'))
 let selected=Number.isInteger(requested)&&requested>=1&&requested<=9?requested:active+1,rows,login
 const el=id=>panel.querySelector('#'+id)
 async function refresh(){
  panel.innerHTML='<p>正在读取工单…</p>'
  try{
   const session=await fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.json())
   login=session.login
   rows=await tasks();updateCredits(rows);render()
  }
  catch{
   panel.innerHTML='<p>工单服务未连接。请稍后重试，当前没有新分配。</p><button class="lime" id="retry">重试</button>'
   el('retry').onclick=refresh
  }
 }
 function render(){
  const job=rows[selected-1],b=blocks[selected-1],pending=job.state==='claimed'
  const resume=pending&&login===job.owner
  const auto=job.state!=='open'&&!resume
  const available=rows.some(r=>r.state==='open')
  const hint=resume?'已领取 · 复制指令交给同一 GitHub 账号的 Agent，完成后提交 PR。':auto?'请选择空闲区块，或复制自动选区指令。':'领取后保留 24 小时。复制指令后也可以由 Agent 引导领取。'
  const claim=login?'<button id="claim" class="lime">领取工单 · @'+login+'</button>':'<a id="signClaim" class="lime" href="/api/auth/login">使用 GitHub 登录后领取 ↗</a>'
  panel.innerHTML='<div><div class="jobbar"><b>晴海市 / HARBOR</b><span>'+rows.filter(r=>r.state==='open').length+' / 9 可领取</span><button id="retry">刷新</button></div>'+
   '<div class="jobgrid">'+rows.map(r=>'<button data-slot="'+r.n+'" data-state="'+r.state+'" aria-pressed="'+(r.n===selected)+'"><small>0'+r.n+' · '+labels[r.state]+'</small>'+blocks[r.n-1].name+'</button>').join('')+'</div></div><div class="jobinfo">'+
   '<p><b>'+b.name+'</b>　96 × 96 m　'+(job.bytes||b.bytes)+' B<br>原创街景，保留十字道路，尽量复用公共构件。</p>'+
   (job.state==='open'?claim:
    '<p><b id="owner"></b> · '+labels[job.state]+(job.pr?'　<a href="'+repo+'/pull/'+job.pr+'" target="_blank">PR #'+job.pr+' ↗</a>':'<br>保留至 '+new Date(job.expires).toLocaleString())+'</p>')+
   '<button id="copyJob" class="lime" aria-live="polite" '+(auto&&!available?'disabled':'')+'>参与建设 · 一键复制提示词</button> '+
   (resume?'<button id="releaseJob">释放工单</button>':'')+
   '<p id="jobHint">'+hint+'</p><details><summary>查看提示词</summary><textarea readonly aria-label="建设提示词"></textarea></details>'+
   '<span id="jobError" role="alert"></span><a href="'+repo+'/blob/main/CONTRIBUTING.md" target="_blank">参与指南 ↗</a></div>'
  if(job.owner){
   el('owner').textContent='@'+job.owner
   if(b.author){
    const link=document.createElement('a')
    link.href='https://github.com/'+b.author
    link.rel='noopener noreferrer';link.target='_blank'
    link.innerHTML=avatar(b.author)
    link.append('@'+b.author)
    el('owner').replaceChildren(link)
   }
  }
  el('retry').onclick=refresh
  for(const btn of panel.querySelectorAll('[data-slot]'))btn.onclick=()=>{selected=Number(btn.dataset.slot);render()}
  if(el('signClaim'))el('signClaim').onclick=()=>sessionStorage.setItem('our3a-plot',selected)
  if(el('claim'))el('claim').onclick=async e=>{
   e.currentTarget.disabled=true
   try{await tasks('/claim',{n:job.n});await refresh()}
   catch(error){render();el('jobError').textContent=error.message}
  }
  if(el('releaseJob'))el('releaseJob').onclick=async()=>{
   try{await tasks('/release',{id:job.id});await refresh()}
   catch(error){el('jobError').textContent=error.message}
  }
  const area=panel.querySelector('textarea')
  area.value=[(auto?'请为 Our3A 自动领取一个空闲区块并设计原创街景。':'为 Our3A 0'+selected+' 号「'+b.name+'」设计原创街景。')+'使用 Node 24、git 和已授权的 gh。请先运行 gh auth status。工单服务地址为 https://our3a.tech。请在新的空目录执行：',
   'git clone --depth 1 '+repo+'.git',
   'git clone --depth 1 '+repo+'-CLI.git',
   'cd Our3A',
   'node ../Our3A-CLI/src/our3a.mjs '+(resume?'resume '+job.id:auto?'claim auto':'claim 0'+selected)+' --model "实际模型名" --agent "实际Harness名"',
   '先替换示例名称。收到 Assigned 才开始，只编辑 '+(auto?'Assigned 返回的区块 JSON 文件':'world/harbor/0'+selected+'.json')+' 的 scene，按 CONTRIBUTING.md 用参数和 boxes 生成模型，保留主路，减少 Brotli 字节。',
   '运行 npm ci、npm test、npm run check、npm run build。执行 npm run dev，在 /workshop.html?plot='+(auto?'工单编号':selected)+' 预览并检查模型。确认参与者授权公开作品及自动合并后，运行 node ../Our3A-CLI/src/our3a.mjs submit。用 status 检查结果，报告 PR 链接和字节数。'].join('\n')
  const copy=el('copyJob')
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(area.value);copy.textContent='已复制 · 粘贴给 Agent 开始建设'}
   catch{if(copy.isConnected){panel.querySelector('details').open=true;area.select();copy.textContent='请手动复制下方已选中的提示词'}}
  }
 }
 refresh()
}
