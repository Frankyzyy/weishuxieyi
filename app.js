const $=id=>document.getElementById(id), all=Object.keys(rules), core=all.slice(0,10),extra=all.slice(10), fixed=['独行','绝技','调和','协防干员']
const colors=['','#becbd7','#88d9a0','#77c4ff','#c49aff','#ffd270','#ff9859'], roman=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ']
db.sort((a,b)=>b.tier-a.tier)
db.push(...reserve)
db.forEach((a,i)=>{a.id=i;a.tags=a.coreCovenants.concat(a.additionalCovenants)})
const read=(key,d)=>{try{return JSON.parse(localStorage[key])||d}catch{return d}}
let state=read('guard3',{team:['烛煌','夕','黍','白铁','凯瑟琳','逻各斯','妮芙'].map(n=>db.find(a=>a.name===n).id),elite:[],off:[],ban:[],demo:true}),saved=read('guardPlans',[]),tier=0,draft,timer
function notify(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2300)}
function persist(){try{localStorage.guard3=JSON.stringify(state);localStorage.guardPlans=JSON.stringify(saved);return true}catch{notify('本地存储不可用')}}
function toggle(arr,x){if(arr.includes(x))arr.splice(arr.indexOf(x),1);else arr.push(x)}
function auto(a,s){if(a.selfSelected)return false;let group=a.coreCovenants.length?a.coreCovenants:a.additionalCovenants;return group.length&&group.every(n=>s.off.includes(n))}
function banned(a,s=state){return s.ban.includes(a.id)||auto(a,s)}
function card(a,mode='pool'){
 const {id,name,tags,tier:t,iconPath}=a,s=mode==='ban'?draft:state,ban=banned(a,s),member=s.team.includes(id),squad=mode==='team',selected=mode==='pool'&&member
 const action=mode==='ban'?'mark':squad?'details':'pick'
 const badge=ban?'禁':selected?'✓':squad&&s.elite.includes(id)?'★':''
 return `<button class="card ${ban?'disabled':selected?'selected':''}" style="--tier:${colors[t]}" onclick="${action}(${id})" title="${name} · ${tags.join(' / ')}${ban?' · 已禁用':''}"><img src="${iconPath}" alt=""><em>${roman[t]}</em>${decor(id,squad)}<b>${name}</b>${badge?'<u>'+badge+'</u>':''}</button>`
}
function tiers(){
 $('tiers').innerHTML=roman.map((r,i)=>`<button class="${tier===i?'chosen':''}" onclick="tier=${i};tiers();roster()" style="border-bottom:2px solid ${colors[i]||'var(--a)'}">${r||'全部阶次'}</button>`).join('')
}
$('traits').innerHTML=[core,extra].map((arr,i)=>`<select aria-label="${i?'附加':'核心'}盟约" id="f${i}" onchange="roster()"><option value="">全部${i?'附加':'核心'}盟约</option>${arr.map(n=>'<option>'+n+'</option>').join('')}</select>`).join('')+'<button onclick="reset()">重置筛选</button>'
function reset(n=''){
 tier=0;tiers();$('q').value='';$('f0').value=core.includes(n)?n:'';$('f1').value=extra.includes(n)?n:'';roster()
}
function match(a,q){return [a.name,...a.tags].join(' ').toLowerCase().includes(q.trim().replaceAll('维什黛尔','维什戴尔').toLowerCase())}
function roster(keep=false){
 const list=pool().filter(a=>(!tier||a.tier===tier)&&match(a,$('q').value)&&['f0','f1'].every(f=>!$(f).value||a.tags.includes($(f).value))&&(!$('hide').checked||!banned(a)))
 $('total').textContent=list.length+' / '+pool().length
 $('cards').innerHTML=list.map(a=>card(a)).join('')||'<p style="grid-column:1/-1">没有符合条件的干员</p>'
 if(!keep)$('cards').scrollTop=0
}
function pick(id){
 if(banned(db[id]))return notify('本局已禁用该干员')
 if(state.team.length>=12&&!state.team.includes(id))return notify('小队已满，请先移出一名干员')
 toggle(state.team,id);state.elite=state.elite.filter(i=>state.team.includes(i));render()
}
function calculate(s){
 let counts=Object.fromEntries(all.map(n=>[n,0]))
 for(let id of s.team)for(let n of effective(id,s))if(!s.off.includes(n))counts[n]++
 counts.绝技=s.elite.length
 if(counts.调和)for(let n of core)if(counts[n])counts[n]++
 return all.filter(n=>counts[n]).map(n=>{
  let v=counts[n],min=rules[n].minimumCount,on=v>=min&&v<=(rules[n].maximumCount||Infinity)
  return {n,v,min,on}
 }).sort((a,b)=>b.on-a.on||b.v-a.v)
}
function render(change=true){
 if(change)state.demo=false
 prepare();persist();roster(true);toolbar()
 const {team,off,ban}=state,rows=calculate(state)
 $('bans').innerHTML=[...off,...ban.map(i=>db[i].name)].map(n=>'<span>'+n+'</span>').join('')+(off.length+ban.length?'共禁用 '+pool().filter(a=>banned(a)).length+' 名干员':'尚未设置 · 按游戏准备界面录入')
 $('count').textContent=team.length+' / 12'
 $('squad').innerHTML=Array.from({length:12},(_,i)=>i<team.length?card(db[team[i]],'team'):`<button class="empty" onclick="browse()" aria-label="添加干员"><small>${String(i+1).padStart(2,'0')}</small>+</button>`).join('')
 $('teamHint').textContent=(state.demo?'示例阵容 · ':'')+'点击队员配装、设为精锐或移出'
 $('active').textContent=rows.filter(x=>x.on).length+' 项已激活'
 $('stats').innerHTML=rows.map(({n,v,min,on})=>`<button class="row ${on?'on':''}" onclick="browse('${n}')" title="筛选相关干员"><img src="icons/covenants/${n}.png" alt=""><b>${n}</b><div>${Array.from({length:min},(_,j)=>'<s class="'+(j<v?'lit':'')+'"></s>').join('')}</div>${v}/${min}<span>${on?'已激活':v>min?'已超出':'差 '+(min-v)+' 人'}</span></button>`).join('')||'<p>加入干员后显示盟约进度</p>'
}
function browse(n=''){reset(n==='绝技'?'':n);$('q').focus();$('q').scrollIntoView({block:'center'});if(n==='绝技')notify('点击小队中的干员设置精锐')}
function clearTeam(){delete state.guide;state.team=[];state.elite=[];render()}
const modal=$('modal')
function show(title,body){
 modal.innerHTML=`<div class="flex"><h2>${title}</h2><i></i><button onclick="modal.close()">关闭</button></div>${body}`
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function details(id){
 let a=db[id],elite=state.elite.includes(id)
 show(a.name+' · '+roman[a.tier]+' 阶',`<p>${effective(id,state).map(n=>n+(state.off.includes(n)?'（缺席）':'')).join(' / ')}</p>${['normal','elite'].map((k,i)=>'<h3>'+(i?'精锐':'普通')+'</h3><p>'+(a[k]?.traits||[]).map(t=>t.traitDescription.replaceAll('<','〈').replaceAll('>','〉')).join('<br>')+'</p>').join('')}${loadout(id)}<div class="flex"><button onclick="gear(${id})">配装</button><button class="primary" onclick="toggle(state.elite,${id});modal.close();render()">${elite?'取消精锐':'设为精锐'}</button><button onclick="modal.close();pick(${id})">移出小队</button></div>`)
}
function edit(){
 draft=structuredClone(state)
 show('本局禁选',`<p>选择缺席的盟约，或直接点选禁用干员。自动禁用的干员随盟约恢复。</p><div id="groups"></div><h3>禁用干员</h3><input id="bq" type="search" placeholder="搜索干员 / 盟约" oninput="preview()"><div id="banCards"></div><div class="flex bottom"><button onclick="draft.off=[];draft.ban=[];preview()">重置</button><i></i><small id="impact"></small><button class="primary" onclick="applyBan()">应用禁选</button></div>`)
 preview()
}
function preview(){
 $('groups').innerHTML=[core,extra].map((g,i)=>`<h3>${i?'附加':'核心'}盟约</h3><div class="tags">${g.filter(n=>!fixed.includes(n)).map(n=>`<button class="${draft.off.includes(n)?'blocked':''}" onclick="toggle(draft.off,'${n}');preview()"><img src="icons/covenants/${n}.png">${n}</button>`).join('')}</div>`).join('')
 $('banCards').innerHTML=pool().filter(a=>match(a,$('bq').value)).map(a=>card(a,'ban')).join('')
 $('impact').textContent='禁用 '+pool().filter(a=>banned(a,draft)).length+' 人 · 将移出 '+state.team.filter(i=>banned(db[i],draft)).length+' 人'
}
function mark(id){if(!auto(db[id],draft))toggle(draft.ban,id);else if(draft.ban.includes(id))toggle(draft.ban,id);preview()}
function applyBan(){state=draft;for(let k of ['team','elite'])state[k]=state[k].filter(i=>!banned(db[i]));modal.close();render()}
function save(){show('保存方案','<p>编队、精锐状态和本局禁选将保存在当前浏览器中。</p><div class="flex"><input id="name" maxlength="30" value="小队 '+(saved.length+1)+'"><button class="primary" onclick="commit()">保存</button></div>');$('name').select()}
function commit(){saved.unshift({name:$('name').value.trim()||'未命名',data:structuredClone(state)});modal.close();if(persist())notify('方案已保存')}
function plans(){
 show('方案库',saved.length?saved.map((p,i)=>`<div class="flex plan"><b></b><i></i>${p.data.team.length} 人<button onclick="state=structuredClone(saved[${i}].data);modal.close();prepare();reset();render()">载入</button><button onclick="if(confirm('删除该方案？')){saved.splice(${i},1);persist();plans()}">删除</button></div>`).join(''):'<p>尚无保存的方案</p>')
 modal.querySelectorAll('.plan b').forEach((el,i)=>el.textContent=saved[i].name)
}
function help(){show('使用说明',`<p>1. 对照游戏准备界面手动编辑禁选。核心盟约全部缺席时自动禁用该干员。无核心盟约时按全部附加盟约判断。</p><p>2. 先在“我的助战”选择自选干员及阶次，关闭后点名字上阵。在干员库点击头像切换编队。规划区提供 12 个位置，均视为在场。点击队员可设置精锐。点击羁绊筛选相关干员。</p><p>3. 按不同干员统计基础激活门槛。调和为已有核心盟约加 1，独行仅限 1 人，绝技统计精锐人数。变形同构体搭配转职装备会计入盟约。未模拟整备区、装备合成、即时消耗、实际叠层与二阶段效果。</p><p>4. 当前进度自动保存。可将多套方案保存在本机，载入时会替换当前编队与禁选。</p>`)}

const asset=p=>typeof assets==='undefined'?p:assets[p]
const pool=()=>db.filter(a=>!a.selfSelected||state.support[a.id])
function prepare(){
 if(state.guide<10&&!state.guideRevision)delete state.guide
 state.support??={};state.gear??={}
 for(let id of Object.keys(state.gear))if(!state.team.includes(+id))delete state.gear[id]
 for(let a of reserve){
  a.tier=state.support[a.id]||0
  a.tags=a.coreCovenants.filter(n=>!state.off.includes(n))
  if(!a.tags.length)a.tags=['协防干员']
 }
}
function effective(id,s){
 let names=(s.gear?.[id]||[]).map(g=>items[g.i].name)
 return [...new Set(db[id].tags.concat(names.includes('变形同构体')?names.map(n=>transfer[n]).filter(Boolean):[]))]
}
function decor(id,squad){
 let set=squad?state.gear[id]||[]:[]
 return `<span class="badges">${state.support[id]?'助':''}${set.map(g=>`<img src="${asset(items[g.i].iconPath)}" title="${items[g.i].name}${g.up?' · 进阶':''}">`).join('')}</span>`
}
let view=0
function toolbar(){
 const ids=Object.keys(state.support).map(Number)
 $('carry').textContent='我的助战 · '+ids.length
 $('summary').innerHTML=ids.map(id=>`<button class="mini ${banned(db[id])?'blocked':''}" onclick="pick(${id})">${state.team.includes(id)?'✓ ':''}${db[id].name}</button>`).join('')||'设置本局携带干员' 
 const picks=routes.map((b,i)=>({b,i,bad:conflict(b).length})).sort((x,y)=>x.bad-y.bad||Number(y.i>=wisadelStart)-Number(x.i>=wisadelStart)||Number(y.i>=16)-Number(x.i>=16))
 const types=['精选','维什戴尔','锏核心','空弦核心','历史更新','全部']
 const visible=picks.filter(({b,i})=>[i>=16||i===11||i===10,b.carry==='维什戴尔',[12,16,17].includes(i),[0,14,18,19].includes(i),i<currentId,true][view])
 $('routeTabs').innerHTML=types.map((t,i)=>`<button class="${i===view?'chosen':''}" onclick="view=${i};toolbar()">${t}</button>`).join('')
 $('featured').innerHTML=visible.map(({b,i,bad})=>`<button onclick="guides(${i})"><img alt="" src="${asset(findOp(b.kit[0].split(' ')[0]).iconPath)}"><span><b>${b.title}</b><small class="${bad?'red':''}">${bad?'有禁选冲突':b.model?'机制推演 · 未核实视频':b.date?b.date+' · '+(b.variant?'衍生配队':b.carry?'自选 '+roman[b.carryTier||5]+' 阶':'查看运营'):'12.05 · 森空岛 167 条评论'}</small></span></button>`).join('')
 let b=routes[state.guide]
 $('route').innerHTML=b?`<p><button style="float:right" onclick="guides(${state.guide})">查看路线</button><b>${state.guide<currentId?"历史更新 · ":""}${b.title}</b>　${b.bonds.join(' · ')}<br>${b.tip}</p>`:''
}
let preset=false
function supports(){
 show('我的助战',`<p>自选干员按本局阶次携带，Ⅴ、Ⅵ 阶各限 2 人。核心盟约缺席时改为协防。预设助战可标记原有干员，保留其特质和禁选限制。</p>
 <div id="picked" class="tags"></div><div class="flex line"><select onchange="preset=this.value==='1';supportList()"><option value="0">自选干员</option><option value="1" ${preset?'selected':''}>预设助战</option></select><input type="search" id="sq" placeholder="搜索干员" oninput="supportList()"></div><div id="choices" class="choices"></div><p id="msg"></p>`)
 supportList()
}
function supportList(){
 let entries=Object.entries(state.support)
 $('picked').innerHTML=[5,6].map(t=>roman[t]+' 阶 '+entries.filter(([i,v])=>db[i].selfSelected&&v===t).length+'/2').join('　')+entries.map(([i,v])=>`<button onclick="carryOp(${i},0)">${roman[v]} ${db[i].name} ×</button>`).join('')
 $('choices').innerHTML=db.filter(a=>!!a.selfSelected!==preset&&match(a,$('sq').value)).map(a=>`<div class="unit"><img src="${asset(a.iconPath)}"><div>${a.name}<small>${a.tags.join(' · ')}</small></div><i></i>${(preset?[a.tier]:[5,6]).map(t=>`<button class="${state.support[a.id]===t?'chosen':''}" onclick="carryOp(${a.id},${t})">${roman[t]}</button>`).join('')}</div>`).join('')||'未找到干员'
}
function carryOp(id,t){
 let a=db[id],s=state.support
 if(!t||s[id]===t){
  delete s[id]
  if(a.selfSelected){for(let k of ['team','elite','ban'])state[k]=state[k].filter(x=>x!==id)}
 }else{
  if(a.selfSelected&&Object.keys(s).filter(i=>db[i].selfSelected&&s[i]===t).length>=2){$('msg').textContent='该阶次已满，请先取消一名。';return}
  s[id]=t
 }
 $('msg').textContent='已更新，关闭后点击助战姓名即可上阵。'
 render(false);supportList()
}
function loadout(id){
 return '<div class="slots">'+Array.from({length:2},(_,j)=>{
 let g=state.gear[id]?.[j],item=items[g?.i]
 return !item?`<button onclick="gear(${id})">＋ 添加装备</button>`:`<div class="unit"><img src="${asset(item.iconPath)}"><div>${item.name}<small>${g.up?'进阶':'初始'}</small></div><i></i><button onclick="removeGear(${id},${j})">卸下</button></div>`
 }).join('')+'</div>'
}
function removeGear(id,j){state.gear[id].splice(j,1);render();gear(id)}
function gear(id=state.team[0]){
 show('装备库 · '+items.length,`<div class="flex line">${id===undefined?'先编入干员即可配装':`<select id="target" onchange="gear(+this.value)">${state.team.map(i=>`<option value="${i}" ${i===id?'selected':''}>${db[i].name}</option>`).join('')}</select>`}<input type="search" id="eq" placeholder="装备名 / 效果 / 盟约" oninput="equipmentList()"></div>
 ${id===undefined?'':loadout(id)}<div class="flex line"><select id="et" onchange="equipmentList()"><option value="">全部阶次</option>${roman.slice(1).map((r,i)=>`<option value="${i+1}">${r} 阶</option>`).join('')}</select><label><input type="checkbox" id="job" onchange="equipmentList()"> 转职相关</label></div>
 <small id="eqmsg">${id===undefined?'仅浏览':effective(id,state).join(' · ')}　变形同构体与对应装备同时佩戴才增加盟约。</small><div class="choices" id="eqList"></div>`)
 equipmentList()
}
function effect(a){return (a?.effectDescription||'').replaceAll('<','〈').replaceAll('>','〉')}
function equipmentList(){
 let id=$('target')?.value
 $('eqList').innerHTML=items.map((a,i)=>{
 let job=transfer[a.name],normal=effect(a.normal),up=effect(a.elite)
 if(($('et').value&&a.tier!==+$('et').value)||($('job').checked&&!job&&a.name!=='变形同构体')||![a.name,normal,up,job||''].join('').includes($('eq').value.trim()))return ''
 let use=/装备时.*销毁/.test(normal)
 return `<div class="item"><div class="unit"><img src="${asset(a.iconPath)}"><b>${roman[a.tier]} · ${a.name}</b><i></i>${job?'转职 '+job:''}</div><p>${normal}</p>${up?'<p>进阶 · '+up+'</p>':''}${use?'即时消耗 · 仅查阅':id===undefined?'':`<button onclick="equip(${id},${i},false)">装备</button> ${up?`<button onclick="equip(${id},${i},true)">装备进阶版</button>`:''}`}</div>`
 }).join('')||'未找到装备'
}
function equip(id,i,up){
 let arr=state.gear[id]??=[]
 if(arr.length===2){$('eqmsg').textContent='两个装备位已满，请先卸下一件。';return}
 arr.push({i,up});render();gear(id)
}

const routes=[
 {
  "title": "三莱精奥 · 空弦小羊",
  "bonds": [
   "莱塔尼亚",
   "精准",
   "奥术",
   "灵巧",
   "远见"
  ],
  "mid": [
   "空弦",
   "渡桥",
   "承曦格雷伊",
   "卡达",
   "霍尔海雅",
   "折光"
  ],
  "late": [
   "空弦",
   "艾雅法拉",
   "霍尔海雅",
   "纯烬艾雅法拉",
   "华法琳",
   "承曦格雷伊",
   "薇薇安娜",
   "阿米娅"
  ],
  "promote": [
   "空弦",
   "艾雅法拉",
   "霍尔海雅"
  ],
  "kit": [
   "空弦 精准狙击镜",
   "艾雅法拉 奥术法阵"
  ],
  "tip": "四本先找空弦、霍尔海雅，均用一技能。华法琳与阿米娅分别朝向两人，空弦朝纯烬艾雅法拉。用薇薇安娜补三莱，优先精锐艾雅法拉，不再为黑键占位。",
  "author": "小章鱼君z",
  "date": "12.06",
  "ref": "leithanien-1202",
  "video": "BV1vsCMzgEFA",
  "variant": false
 },
 {
  "title": "乌萨斯 · 冻河转层",
  "bonds": [
   "乌萨斯",
   "迅捷",
   "奥术"
  ],
  "mid": [
   "折桠",
   "烈夏",
   "真理",
   "乌啾",
   "青枳",
   "陨星"
  ],
  "late": [
   "折桠",
   "乌啾",
   "维伊",
   "怒潮凛冬",
   "塔露拉",
   "冻河",
   "W",
   "霍尔海雅"
  ],
  "promote": [
   "冻河",
   "乌啾"
  ],
  "kit": [
   "冻河 迅捷作战粮",
   "塔露拉 奥术法阵"
  ],
  "tip": "烈夏开场给临时层，先留折桠和乌啾跨回合转固定层。让冻河覆盖主击杀区，W 每轮补迅捷。塔露拉来后保持六乌，补霍尔海雅开奥术。缺塔露拉先用真理，缺冻河留青枳。",
  "model": true,
  "variant": false
 },
 {
  "title": "维多利亚 · 六维灵迅",
  "bonds": [
   "维多利亚",
   "坚守",
   "灵巧",
   "迅捷"
  ],
  "mid": [
   "云迹",
   "霜叶",
   "青枳",
   "陨星",
   "涤火杰西卡",
   "水灯心",
   "凯瑟琳"
  ],
  "late": [
   "涤火杰西卡",
   "青枳",
   "烛煌",
   "Miss.Christine",
   "哈洛德",
   "水灯心",
   "凯瑟琳",
   "华法琳"
  ],
  "promote": [
   "涤火杰西卡",
   "烛煌"
  ],
  "kit": [
   "烛煌 终极维式重锤",
   "涤火杰西卡 坚守盾牌",
   "华法琳 灵巧涡轮手套"
  ],
  "tip": "复奏开局，先用陨星和云迹叠副盟约。第 6–10 回合优先找涤火杰西卡，分散装备提高叠层。后期用凯瑟琳代替自选位，青枳同时补坚守和迅捷，华法琳补灵巧。",
  "author": "阿巴阿ba阿baa",
  "date": "12.05",
  "ref": "victoria-6222",
  "video": "BV17Xk8zqEKD",
  "variant": false
 },
 {
  "title": "炎维双核 · 仇白烛煌",
  "bonds": [
   "炎",
   "维多利亚",
   "灵巧",
   "迅捷"
  ],
  "mid": [
   "陨星",
   "云迹",
   "风絮",
   "仇白",
   "拜松",
   "华法琳",
   "W"
  ],
  "late": [
   "仇白",
   "风絮",
   "烛煌",
   "涤火杰西卡",
   "水灯心",
   "W",
   "华法琳",
   "魔王"
  ],
  "promote": [
   "烛煌",
   "仇白"
  ],
  "kit": [
   "烛煌 灼燃维式重锤",
   "仇白 炎国短刀"
  ],
  "tip": "前期留对子，第五回合左右冲三本。华法琳对陨星，W 补迅捷。缺风絮先靠灵巧过渡，缺杰西卡先拿水灯心。六本烛煌同时加入两家，能稳定触发元素爆发再换下陨星。",
  "author": "丨双生花丨15000杯卫王",
  "date": "12.04",
  "ref": "yan-lingxun",
  "video": "BV1cXkszAEdT",
  "variant": false
 },
 {
  "title": "谢拉格 · 永续二本",
  "bonds": [
   "谢拉格",
   "精准",
   "灵巧",
   "迅捷",
   "坚守"
  ],
  "mid": [
   "角峰",
   "陨星",
   "承曦格雷伊",
   "雪猎",
   "哈洛德"
  ],
  "late": [
   "雪猎",
   "角峰",
   "陨星",
   "承曦格雷伊",
   "哈洛德",
   "青枳",
   "空弦"
  ],
  "promote": [
   "雪猎",
   "承曦格雷伊",
   "空弦",
   "角峰",
   "陨星"
  ],
  "kit": [
   "雪猎 精准狙击镜",
   "承曦格雷伊 谢拉格不融冰"
  ],
  "tip": "留二本反复拿角峰叠谢拉格，三阶靠合成奖励找青枳与空弦。承曦格雷伊带冰清杂，雪猎对精英。规划器只列一名雪猎，留一格给重复输出或补控。",
  "author": "扬汤yangtang",
  "date": "12.09",
  "ref": "kjerag-2ben",
  "video": "BV1VHCBzREeB",
  "variant": false
 },
 {
  "title": "阿戈尔 · 部署回转",
  "bonds": [
   "阿戈尔",
   "灵巧",
   "助力",
   "聚合"
  ],
  "mid": [
   "幽灵鲨",
   "安哲拉",
   "斯卡蒂",
   "深巡",
   "水月",
   "白铁"
  ],
  "late": [
   "浊心斯卡蒂",
   "安哲拉",
   "归溟幽灵鲨",
   "水月",
   "乌尔比安",
   "克莱门莎",
   "帕拉斯",
   "纯烬艾雅法拉"
  ],
  "promote": [
   "浊心斯卡蒂",
   "安哲拉"
  ],
  "kit": [
   "浊心斯卡蒂 迅捷作战粮",
   "克莱门莎 精准狙击镜"
  ],
  "tip": "先用斯卡蒂部署加层，让安哲拉收尾。浊心斯卡蒂覆盖反复部署的队员，归溟幽灵鲨靠近本家回技力。帕拉斯朝向安哲拉补助力，乌尔比安靠近主输出。没拿到六阶前留深巡。",
  "model": true,
  "variant": false
 },
 {
  "title": "大变伊 · 海沫转精准",
  "bonds": [
   "伊比利亚",
   "精准",
   "灵巧",
   "奥术",
   "聚合"
  ],
  "mid": [
   "海沫",
   "旅骨",
   "蓝毒",
   "华法琳",
   "霍尔海雅",
   "卡达"
  ],
  "late": [
   "海沫",
   "旅骨",
   "蓝毒",
   "流明",
   "瑰盐",
   "棘刺",
   "霍尔海雅",
   "华法琳",
   "逻各斯"
  ],
  "promote": [
   "海沫",
   "棘刺",
   "霍尔海雅"
  ],
  "kit": [
   "海沫 变形同构体",
   "海沫 精准狙击镜",
   "逻各斯 奥术法阵"
  ],
  "tip": "变形者集群开局。三本优先海沫和旅骨，海沫转精准后让华法琳朝她。四本找霍尔海雅并碰棘刺，五本追逻各斯。八人口暂缓逻各斯，保六伊与聚合。",
  "author": "断沨",
  "date": "12.04",
  "ref": "iberia-bianxing",
  "video": "BV1xpkxzrEDg",
  "variant": false
 },
 {
  "title": "六卡 · 不屈突袭",
  "bonds": [
   "卡西米尔",
   "突袭",
   "不屈"
  ],
  "mid": [
   "野鬃",
   "砾",
   "摆渡人",
   "宴",
   "瑕光",
   "杰克"
  ],
  "late": [
   "玛恩纳",
   "砾",
   "野鬃",
   "瑕光",
   "耀骑士临光",
   "锏",
   "史尔特尔",
   "隐德来希"
  ],
  "promote": [
   "玛恩纳",
   "砾",
   "耀骑士临光"
  ],
  "kit": [
   "玛恩纳 精准狙击镜",
   "砾 源石溶剂"
  ],
  "tip": "卡莱莎开局，二本先让砾反复部署，避开治疗区。三本补瑕光，四本找玛恩纳，五本补耀骑士临光。锏未到先用焰尾，保六卡与三不屈。",
  "author": "猫鱼喵喵喵喵喵喵喵喵",
  "date": "12.07",
  "ref": "kazimierz-simple",
  "video": "BV1tNkSz3EPd",
  "variant": false
 },
 {
  "title": "叙拉古 · 贝洛内走地",
  "bonds": [
   "叙拉古",
   "迅捷",
   "谢拉格"
  ],
  "mid": [
   "拉普兰德",
   "复奏",
   "奥斯塔",
   "伺夜",
   "忍冬",
   "陨星"
  ],
  "late": [
   "贝洛内",
   "斥罪",
   "忍冬",
   "安洁莉娜",
   "铃兰",
   "伺夜",
   "W",
   "魔王"
  ],
  "promote": [
   "贝洛内",
   "斥罪",
   "忍冬"
  ],
  "kit": [
   "贝洛内 变形同构体",
   "贝洛内 谢拉格不融冰",
   "斥罪 变形同构体",
   "斥罪 谢拉格不融冰"
  ],
  "tip": "贾维二本刷复奏，七至八回合升三、四本。铃兰朝忍冬，W 补迅捷，贝洛内用一技能。精锐双输出后再用两套冰转配魔王开谢拉格。转职不足优先保六叙。",
  "author": "YaCkylove",
  "date": "12.05",
  "ref": "siracusa-fenjue",
  "video": "BV1GKkYziEzw",
  "variant": false
 },
 {
  "title": "萨尔贡 · 迅捷连放",
  "bonds": [
   "萨尔贡",
   "迅捷"
  ],
  "mid": [
   "泡泡",
   "莎草",
   "至简",
   "陨星",
   "云迹",
   "W"
  ],
  "late": [
   "鸿雪",
   "莎草",
   "至简",
   "真言",
   "佩佩",
   "异客",
   "W",
   "塞雷娅",
   "卡涅利安"
  ],
  "promote": [
   "W",
   "塞雷娅",
   "鸿雪"
  ],
  "kit": [
   "鸿雪 精准狙击镜",
   "W 迅捷作战粮"
  ],
  "tip": "娜仁图亚策略。开局三萨减升本花费，缺牌就先上三本。塞雷娅对 W 复制迅捷，六萨靠频繁开技累积增益。缺真言先用泡泡。八人口可撤塞雷娅，保留 W 与卡涅利安。",
  "author": "纯这昵称不够长呢",
  "date": "12.06",
  "ref": "sargon-swift",
  "video": "BV1RjCPzFEDM",
  "variant": false
 }
]
const currentId=routes.length
routes.push({
 title:'二本迅捷叙拉古 · 贾维',bonds:['叙拉古','精准','迅捷','绝技','奥术'],
 mid:['拉普兰德','复奏','奥斯塔','陨星','波登可'],
 late:['贝洛内','霍尔海雅','伺夜','斥罪','W','忍冬','荒芜拉普兰德','铃兰'],
 tip:'二本先拿拉普兰德、复奏、奥斯塔开三叙，陨星和波登可开迅捷。利用奥斯塔送的免费刷新，每轮主动刷新一次触发复奏。三叙稳定后再升本，忍冬到手叠双盟约，伺夜收击杀。后期让忍冬站在铃兰正前一格，W 补迅捷，贝洛内和斥罪吃叙拉古层数。优先精锐伺夜和荒芜拉普兰德，开启绝技。',kit:['贝洛内 迅捷作战粮','霍尔海雅 精准狙击镜'],promote:['伺夜','荒芜拉普兰德']
})
routes.push(
{
 title:'莫菲丝 · 洛洛六维',date:'12.10',author:'樱烛花火_Official',video:'BV1t9CjzpEam',ref:'victoria-luoluo',carry:'莫菲丝',
 bonds:['维多利亚','灵巧','坚守','绝技'],mid:['云迹','承曦格雷伊','空弦','渡桥','青枳','涤火杰西卡','白铁','凯瑟琳'],
 late:['莫菲丝','涤火杰西卡','白铁','凯瑟琳','水灯心','慕斯','塞雷娅','隐德来希'],
 tip:'洛洛「自发制造」｜第 2–6 回合留二本找云迹，让空弦与渡桥相向攒远见。第 7 回合左右跳四本，给队员分装备，靠涤火杰西卡叠维多利亚。五本找莫菲丝精锐，凑齐六维后把她围在中央，利用周围五位本家的开技共享装备。',
 kit:['莫菲丝 终极维式重锤','莫菲丝 伊比利亚骨刺刀','白铁 多功能补剂','涤火杰西卡 坚守盾牌','水灯心 佣兵名牌','凯瑟琳 灼燃维式重锤','慕斯 瓶装烈性反应'],promote:['莫菲丝','涤火杰西卡']
},
{
 title:'四姓家奴锏 · 转维',date:'12.04',author:'Mortalvl',video:'BV1aSkWzLEBU',ref:'tiepi-jian',
 bonds:['卡西米尔','谢拉格','莱塔尼亚','维多利亚','调和'],mid:['“暴躁铁皮”','云迹','星极','镜匠','渡桥','空弦'],
 late:['锏','魔王','薇薇安娜','哈洛德','塞雷娅','缪尔赛思','“暴躁铁皮”','烛煌'],
 tip:'森蚺速六分支｜二本用云迹和星极凑奇迹，空弦与渡桥互叠远见。奇迹接近 100 层再考虑第 8 回合跳四、第 10 回合上六。缪尔赛思提供转职球，锏配维式重锤补第四家。薇薇安娜补卡西米尔和莱塔尼亚，哈洛德补谢拉格与维多利亚，魔王调和，塞雷娅朝向魔王。缺转职或魔王时先保道中。',
 kit:['锏 变形同构体','锏 维式重锤','“暴躁铁皮” 源石溶剂','“暴躁铁皮” 虹彩活血饮料'],promote:['锏','魔王']
},
{
 title:'二本灵巧不屈 · 卡西米尔',date:'12.07',author:'猫鱼喵喵喵喵喵喵喵喵',video:'BV1tNkSz3EPd',ref:'kazimierz-simple',
 bonds:['卡西米尔','灵巧','不屈','突袭'],mid:['砾','摆渡人','宴','野鬃','云迹','霜叶'],
 late:['砾','玛恩纳','瑕光','耀骑士临光','薇薇安娜','锏','隐德来希','华法琳','史尔特尔'],
 tip:'卡莱莎「食腐之蝶」｜第 4–7 回合在二本找砾，摆渡人和宴补不屈，云迹配霜叶开灵巧。让砾在治疗范围外反复部署叠层，瑕光避开砾。第 8 回合后再升本找玛恩纳，五本换入隐德来希同步叠灵巧与不屈。后期以六卡为目标，八人口可先不上史尔特尔。',
 kit:['玛恩纳 精准狙击镜','砾 源石溶剂','砾 乌萨斯呼吸器'],promote:['砾','玛恩纳']
},
{
 title:'四合院 · 空弦核心',date:'12.05',author:'bili_在雨中奔跑的帅哥',video:'BV1AJCAzuEcT',ref:'jianlei-fenjue',
 bonds:['精准','远见','灵巧','维多利亚'],mid:['空弦','渡桥','华法琳','承曦格雷伊','云迹','星极'],
 late:['空弦','华法琳','阿米娅','Mon3tr','承曦格雷伊','逻各斯','烛煌','涤火杰西卡'],
 tip:'坚雷焚诀｜四本优先开精准和远见，空弦与渡桥相向，坚雷指令给空弦。五本把阿米娅、华法琳从不同方向对准空弦，Mon3tr 紧邻抬上限。六本找烛煌，空弦转维后朝向烛煌，让精准、远见与维多利亚一起涨。没有转职球就先保留经济组合。',
 kit:['空弦 变形同构体','空弦 维式重锤','逻各斯 灼燃维式重锤','烛煌 终极维式重锤'],promote:['空弦','华法琳','阿米娅']
},
{
 title:'四合院 · 佩佩精灵奥',date:'12.03',author:'深糖幻梦QAQ',video:'BV1sYkzzGEKE',ref:'sihe-1202',
 bonds:['灵巧','精准','奥术','奇迹'],mid:['卡达','云迹','承曦格雷伊','霍尔海雅','星极','华法琳'],
 late:['佩佩','凛御银灰','阿米娅','Mon3tr','霍尔海雅','承曦格雷伊','云迹','薇薇安娜'],
 tip:'复奏一本流｜前五轮攒对子，第六轮左右连升到三本，再借对子找高阶牌。佩佩居中，凛御银灰站在她身后朝向她，阿米娅从侧面朝向佩佩，Mon3tr 贴邻。把眩晕或沉睡集中在佩佩周围八格，带动背后干员叠层；转奥术后可多叠一项。',
 kit:['佩佩 变形同构体','佩佩 奥术法阵','霍尔海雅 精准狙击镜'],promote:['佩佩','凛御银灰','阿米娅','Mon3tr']
})

routes.push(...[
 {
  "title": "锏 · 三家免转职",
  "bonds": [
   "卡西米尔",
   "谢拉格",
   "莱塔尼亚",
   "调和"
  ],
  "mid": [
   "云迹",
   "星极",
   "渡桥",
   "空弦",
   "角峰",
   "雪猎"
  ],
  "late": [
   "锏",
   "薇薇安娜",
   "哈洛德",
   "魔王",
   "塞雷娅",
   "空弦",
   "雪猎",
   "纯烬艾雅法拉"
  ],
  "promote": [
   "锏",
   "魔王",
   "薇薇安娜"
  ],
  "kit": [
   "锏 终极维式重锤",
   "锏 佣兵名牌"
  ],
  "tip": "速六锏的无转职分支。云迹配星极，空弦与渡桥相向。拿到锏、魔王后，薇薇安娜补卡西米尔与莱塔尼亚，雪猎补谢拉格。塞雷娅朝魔王，空弦朝雪猎。没有同构体时把两个装备位都留给输出。",
  "author": "Mortalvl",
  "date": "12.04",
  "ref": "tiepi-jian",
  "video": "BV1aSkWzLEBU",
  "variant": true
 },
 {
  "title": "锏 · 不屈再部署",
  "bonds": [
   "卡西米尔",
   "不屈",
   "突袭"
  ],
  "mid": [
   "砾",
   "摆渡人",
   "宴",
   "野鬃",
   "瑕光",
   "杰克"
  ],
  "late": [
   "锏",
   "砾",
   "瑕光",
   "耀骑士临光",
   "玛恩纳",
   "薇薇安娜",
   "史尔特尔",
   "隐德来希"
  ],
  "promote": [
   "锏",
   "砾",
   "玛恩纳"
  ],
  "kit": [
   "锏 变形同构体",
   "锏 不屈弹射器",
   "玛恩纳 精准狙击镜"
  ],
  "tip": "六卡练功的锏转不屈分支。前期由砾承担反复部署，先稳住不屈层数。六本锏携带转职两件套，利用再次部署补层，玛恩纳留在安全位。没球时先靠史尔特尔和隐德来希补不屈。",
  "author": "猫鱼喵喵喵喵喵喵喵喵",
  "date": "12.07",
  "ref": "kazimierz-simple",
  "video": "BV1tNkSz3EPd",
  "variant": true
 },
 {
  "title": "空弦 · 双转六莱",
  "bonds": [
   "莱塔尼亚",
   "精准",
   "远见",
   "奥术",
   "聚合"
  ],
  "mid": [
   "空弦",
   "渡桥",
   "折光",
   "薇薇安娜",
   "纯烬艾雅法拉",
   "华法琳"
  ],
  "late": [
   "空弦",
   "纯烬艾雅法拉",
   "薇薇安娜",
   "折光",
   "艾雅法拉",
   "霍尔海雅",
   "逻各斯",
   "华法琳"
  ],
  "promote": [
   "空弦",
   "纯烬艾雅法拉",
   "霍尔海雅"
  ],
  "kit": [
   "空弦 精准狙击镜",
   "霍尔海雅 变形同构体",
   "霍尔海雅 莱塔尼亚小鼓",
   "逻各斯 变形同构体",
   "逻各斯 莱塔尼亚小鼓"
  ],
  "tip": "空弦负责远见经济，先与渡桥互叠，奶羊到场后改朝奶羊。四本先精锐奶羊，五本找霍尔海雅，后补逻各斯。双小鼓转职凑六莱，缺一套就留车尔尼顶替未转职位。",
  "author": "柠檬味の小小猪",
  "date": "12.07",
  "ref": "leithanien-logos",
  "video": "BV1ntkdzSEf4",
  "variant": true
 },
 {
  "title": "空弦 · 精准萨谢",
  "bonds": [
   "萨尔贡",
   "谢拉格",
   "精准",
   "灵巧"
  ],
  "mid": [
   "空弦",
   "渡桥",
   "承曦格雷伊",
   "莎草",
   "至简",
   "泡泡"
  ],
  "late": [
   "空弦",
   "鸿雪",
   "至简",
   "真言",
   "莎草",
   "佩佩",
   "异客",
   "凛御银灰",
   "霍尔海雅"
  ],
  "promote": [
   "空弦",
   "鸿雪",
   "佩佩",
   "真言",
   "至简"
  ],
  "kit": [
   "空弦 精准狙击镜",
   "真言 变形同构体",
   "真言 谢拉格不融冰",
   "至简 变形同构体",
   "至简 谢拉格不融冰"
  ],
  "tip": "杰西卡检索，空弦前期朝渡桥，转输出时朝鸿雪叠精准。银灰站佩佩背后，真言与至简分别转谢补倍率。缺球先用雪猎替霍尔海雅，保住精准；八人口可先不上霍尔海雅。",
  "author": "纯这昵称不够长呢",
  "date": "12.06",
  "ref": "sargon-saxie",
  "video": "BV1RjCPzFEDM",
  "variant": true
 }
])
const wisadelStart=routes.length
routes.push(...[
 {
 title:'维什戴尔 · 精灵谢',date:'12.02',author:'猫鱼喵喵喵喵喵喵喵喵',video:'BV1v8kBzsEen',ref:'kjerag-preci',
 bonds:['谢拉格','精准','灵巧','协防干员'],
 mid:['空弦','雪猎','初雪','耶拉','佩佩','凛御银灰','阿米娅','Mon3tr'],
 late:['维什戴尔','魔王','缪尔赛思','佩佩','凛御银灰','空弦','耶拉','承曦格雷伊'],
 tip:'陈「以己之长」｜适合早出凛御银灰。先用耶拉、初雪和雪猎开谢拉格，空弦朝雪猎。佩佩居中，银灰站她背后，阿米娅对准佩佩，Mon3tr 贴邻。先在道中叠够层数，决战前再上维什戴尔，用不融冰和同构体转谢拉格。缺转职球时保留雪猎，或选下方免转路线。',
 kit:['维什戴尔 变形同构体','维什戴尔 谢拉格不融冰','空弦 谢拉格不融冰','佩佩 变形同构体','佩佩 谢拉格不融冰','凛御银灰 变形同构体','凛御银灰 精准狙击镜'],promote:['维什戴尔','空弦','佩佩','凛御银灰']
 },
 {
 title:'维什戴尔 · 空弦免转',date:'12.05',author:'bili_在雨中奔跑的帅哥',video:'BV1AJCAzuEcT',ref:'jianlei-fenjue',variant:true,
 bonds:['精准','远见','灵巧','协防干员','奥术'],
 mid:['空弦','渡桥','承曦格雷伊','华法琳','云迹','星极'],
 late:['维什戴尔','空弦','承曦格雷伊','霍尔海雅','逻各斯','华法琳','Mon3tr','阿米娅'],
 tip:'坚雷｜没有转职球时选这套。空弦和渡桥相向攒远见，华法琳对空弦，承曦格雷伊补精准与灵巧。五本换阿米娅、Mon3tr 辅助叠层，后期逻各斯接替渡桥。维什戴尔和 Mon3tr 开协防，站在能打到三格外目标的高台。她不转职，精准由另外三名干员凑齐。',
 kit:['维什戴尔 精准狙击镜','维什戴尔 终极维式重锤','空弦 迅捷作战粮'],promote:['维什戴尔','空弦','华法琳']
 },
 {
 title:'维什戴尔 · 洛洛六维',date:'12.10',author:'樱烛花火_Official',video:'BV1t9CjzpEam',ref:'victoria-luoluo',variant:true,
 bonds:['维多利亚','坚守','灵巧','协防干员'],
 mid:['云迹','承曦格雷伊','渡桥','空弦','涤火杰西卡','白铁','凯瑟琳'],
 late:['维什戴尔','涤火杰西卡','白铁','凯瑟琳','水灯心','维娜·维多利亚','塞雷娅','隐德来希'],
 tip:'洛洛「自发制造」｜五名本家和一套维转。前期靠云迹叠灵巧，四本后给队员分装备，塞雷娅朝涤火杰西卡。维什戴尔用同构体与终极维式重锤获得第六个维多利亚席位，把能频繁开技的本家排在她周围。缺同构体时先用慕斯补六维。',
 kit:['维什戴尔 变形同构体','维什戴尔 终极维式重锤','白铁 多功能补剂','涤火杰西卡 坚守盾牌','水灯心 精准狙击镜','维娜·维多利亚 伊比利亚骨刺刀','凯瑟琳 佣兵名牌'],promote:['维什戴尔','涤火杰西卡']
 },
 {
 title:'维什戴尔 · 迅捷六叙',date:'12.05',author:'YaCkylove',video:'BV1GKkYziEzw',ref:'siracusa-fenjue',variant:true,
 bonds:['叙拉古','迅捷','协防干员'],
 mid:['拉普兰德','复奏','奥斯塔','忍冬','伺夜','陨星'],
 late:['维什戴尔','贝洛内','斥罪','忍冬','铃兰','荒芜拉普兰德','W','缪尔赛思'],
 tip:'贾维｜二本用复奏和奥斯塔刷牌，升本后留忍冬，铃兰面向忍冬。W 负责叠迅捷，注意她和自选维什戴尔占两个位置。缪尔赛思提供转职球，给维什戴尔配叙拉古正装补六叙。未凑齐装备时用伺夜过渡，别过早拆掉叠层队。',
 kit:['维什戴尔 变形同构体','维什戴尔 叙拉古正装','贝洛内 迅捷作战粮','斥罪 不退者之盾'],promote:['维什戴尔','荒芜拉普兰德','贝洛内']
 }
].map(b=>({...b,carry:'维什戴尔',carryTier:6})))
const findOp=n=>db.find(a=>a.name===n)
function conflict(b){return [...b.bonds.filter(n=>state.off.includes(n)),...new Set([...b.mid,...b.late].filter(n=>banned(findOp(n))))]}
function guides(index=wisadelStart){
 if(index<0)index=0
 let b=routes[index],bad=conflict(b)
 show(b.model?'按当前特质推演':'12.2 更新后 · 阵容推荐',`<div class="flex line"><select aria-label="切换阵容" onchange="guides(Number(this.value))">${routes.map((x,i)=>`<option value="${i}" ${i===index?'selected':''}>${x.title}${x.model?' · 推演':''}${conflict(x).length?' · 有禁选':''}</option>`).join('')}</select></div>
 <div class="tags line">${b.bonds.map(n=>`<button class="${state.off.includes(n)?'blocked':''}" onclick="modal.close();browse('${n}')"><img src="icons/covenants/${n}.png">${n}</button>`).join('')}</div>
 ${bad.length?'<p class="red">本局冲突 · '+bad.join('、')+'。导入会跳过禁用干员，缺席盟约不计数。</p>':''}
 <p>${b.tip}</p>${b.model?`<small>依据规程 V3_1_1 干员特质推演，未找到更新后可核实的同流派实战。建议精锐：${b.promote.join('、')}</small>`:b.date?`<p><a href="https://www.bilibili.com/video/${b.video}/" target="_blank" rel="noopener">B 站 · ${b.author} ↗</a>　2026.${b.date} · <a href="https://squad-pool.com/arknights-pacts?lu=${b.ref}&v=l" target="_blank" rel="noopener">SquadPool 图文整理 ↗</a></p><small>${b.variant?"衍生配队，视频仅作基础打法参考。":""}日期据图文整理。名单及装备按单人单卡改编，后期预设精锐：${b.promote.join('、')}。${b.carry?'导入后期自动携带'+roman[b.carryTier||5]+'阶'+b.carry+'，已有阶次优先。':''}</small><p class="red" id="guideError"></p>`:`<p><a href="https://www.skland.com/article?id=6541415" target="_blank" rel="noopener">森空岛 · 柠檬味的小小猪 ↗</a>　2026-12-05 · 167 条评论</p><small>后期按原帖推荐的 8 人编队。中期为二本过渡示例，节奏、精锐和配装为规划器建议。狙击镜需要攻击至少 3 格外的目标。</small>`}
 ${['mid','late'].map((k,j)=>`<div class="flex"><h3>${j?'后期成型':'中期叠层'}</h3><i></i><button class="primary" onclick="importTeam(${index},'${k}')">导入${j?'后期':'中期'}</button></div><div class="faces">${b[k].map(n=>`<span class="${banned(findOp(n))?'red':''}"><img src="${asset(findOp(n).iconPath)}">${n}</span>`).join('')}</div>`).join('')}
 <p>后期配装建议 · ${b.kit.join('，')}</p><small>参考社区攻略改编，目标盟约不保证全部激活。导入替换在场阵容和装备，保留禁选及助战，原小队自动备份到方案库。</small>`)
}
function importTeam(i,k){
 let b=routes[i],team=b[k].map(findOp).filter(a=>!banned(a)).map(a=>a.id)
 if(!team.length){$('modal').querySelector('p.red').textContent='此阶段所有干员均被禁用，无法导入。';return}
 const reserveId=b.carry&&findOp(b.carry).id
 const carryTier=b.carryTier||5
 const add=reserveId!=null&&team.includes(reserveId)&&!state.support[reserveId]
 if(add&&Object.keys(state.support).filter(x=>db[x].selfSelected&&state.support[x]===carryTier).length>=2){
  $('guideError').textContent =roman[carryTier]+' 阶自选已满，请先在我的助战中选择'+b.carry+'或腾出一个位置。原队伍未变。'
  $('guideError').scrollIntoView({block:'center'});return
 }
 if(state.team.length)saved.unshift({name:'导入前 · '+new Date().toLocaleTimeString(),data:structuredClone(state)})
 if(add)state.support[reserveId]=carryTier
 state.team=team;state.gear={};state.elite=k==='late'?(b.promote||[]).map(n=>findOp(n).id).filter(id=>team.includes(id)):[];state.guide=i;state.guideRevision=2
 if(k==='late')for(let line of b.kit){
  let [n,item]=line.split(' '),id=findOp(n).id
  if(team.includes(id))(state.gear[id]??=[]).push({i:items.findIndex(a=>a.name===item),up:false})
 }
 modal.close();prepare();reset();render();notify('已导入 '+team.length+' 人，跳过 '+(b[k].length-team.length)+' 人')
}
tiers();render(false)


