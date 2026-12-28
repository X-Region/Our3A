export function decode(text){
 const rows=text.split('\n').filter(l=>l.startsWith('- [')).map((line,i)=>{
  const m=/^- \[([ x])\] 0([1-9]) (\S+) · (空闲|建设中|已完成)(?: · @([\w-]+) · \[#(\d+)\]\(https:\/\/github.com\/X-Region\/Our3A\/pull\/\6\))?$/.exec(line)
  if(!m||+m[2]!==i+1||(m[1]==='x')!==(m[4]==='已完成')||(!m[5])!==(m[4]==='空闲'))throw Error('Invalid task row '+(i+1))
  return {n:i+1,name:m[3],owner:m[5]||'',pr:Number(m[6])||0,done:m[1]==='x'}
 })
 if(rows.length!==9)throw Error('Incomplete board')
 return rows
}
export function encode(rows){
 return '# 晴海市 · 建设任务\n\n通过[建设指南](https://github.com/X-Region/Our3A/blob/main/CONTRIBUTING.md)领取。草稿 PR 分配后开始建设，关闭未合并的 PR 释放工单。本清单由 GitHub Actions 更新。\n\n'+rows.map(({n,name,owner,pr,done})=>
  '- ['+(done?'x':' ')+'] 0'+n+' '+name+' · '+(!pr?'空闲':(done?'已完成':'建设中')+' · @'+owner+' · [#'+pr+'](https://github.com/X-Region/Our3A/pull/'+pr+')')
 ).join('\n')+'\n'
}
export function reserve(rows,n,login,pr){
 const row=rows[n-1]
 if(!row||row.done||row.pr&&row.pr!==pr)throw Error('District already taken')
 if(rows.some(r=>r.n!==n&&!r.done&&(r.owner===login||r.pr===pr)))throw Error('Finish or close previous draft first')
 Object.assign(row,{owner:login,pr})
}
