export function network(blocks,received){
 const rows=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(r=>r.name.startsWith(location.origin+'/'))
 const packs=rows.filter(r=>/districts\/[a-f0-9]{20}/.test(r.name))
 const sum=(items,key)=>items.reduce((n,r)=>n+r[key],0)
 const fmt=n=>(n/1024).toFixed(2)+' KiB'
 return '<p>本页网络估算 '+fmt(sum(rows,'transferSize'))+'（含响应头估值）<br>公共资源与索引响应体 '+fmt(sum(rows,'encodedBodySize')-sum(packs,'encodedBodySize'))+'<br>区块响应体 '+sum(packs,'encodedBodySize')+' B · '+packs.length+' 次请求，含预取与缓存</p>'+
 blocks.map(b=>'<div class="netrow"><b>'+b.name+'</b><span>'+(received.get(b.i)?'已加载':received.has(b.i)?'失败':'未加载')+'　'+b.bytes+' B</span></div>').join('')+
 '<p>缓存命中时网络传输可能为零。排名按独立压缩包计算，实际费用以 CDN 账单为准。</p>'
}
