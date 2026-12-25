let daily=[{date:'2026-12-25',items:initial}],selected=initial[0],currentDate='',dates=[]
const oldStories=legacy.map(([title,place,desc,shots,sounds])=>({title,place,desc,cuts:shots.split('|').map((s,i)=>[s,'',sounds.split('|')[i]])}))
const parts=s=>s.trim().split(/\n+|(?<=[.!?。])\s+/).map(v=>v.trim()).filter(Boolean)
function suggestion(){
let s=$('script').value.trim(),t=$('topic').value.trim()
$('count').textContent=s?parts(s).length+'개 장면 · 순서대로 16컷 구성':'줄거리를 비우면 주제만으로 구성해요.'
if(s)$('suggest').value=names[cat]+' 주연. '+t+' · 아래 줄거리의 사건 순서와 결말을 유지하고, 각 장면을 9:16 실사로 연결. '+s
else basicSuggestion()
let o=options(),hint=idea();$('place').placeholder='장소 예시 · '+hint[1];$('prop').placeholder='소품 예시 · '+hint[2]
if(o.ending)$('suggest').value=names[cat]+' 주연. '+t+' '+s+' · 마지막 장면 '+o.ending
$('suggest').value+=[o.tone,o.place,o.prop].filter(Boolean).map(v=>' · '+v).join('')
if(castIds.length>1&&$('suggest').value)$('suggest').value=groupName(castIds)+' 공동 주연. '+$('suggest').value.replace(names[cat]+' 주연. ','').replace(names[cat]+' 주연, ','')
}
$('script').oninput=$('topic').oninput=suggestion
function dailyUI(){
$('today').className=ep===4?'sel':''
let box=$('dailyBox');box.hidden=ep!==4;if(ep!==4)return
let group=daily.find(g=>g.items.some(v=>v.title===selected.title))||daily[0]
box.innerHTML='<select id="dateChoose" aria-label="에피소드 날짜">'+[...new Set([...dates,...daily.map(x=>x.date)])].map(d=>'<option '+(d===group.date?'selected':'')+'>'+d+'</option>').join('')+'</select><small>매일 오전 7시 · 한국 시간</small>'+group.items.map((v,i)=>'<button class="'+(v.title===selected.title?'sel':'')+'" id="episode'+i+'">'+esc(v.title)+'<small>'+esc(v.place)+(records.includes(v.title)?' · 사용함':'')+'</small></button>').join('')+'<small>새 제작안 3편 · 사진은 기존 컷을 활용한 시안이에요.</small>'
group.items.forEach((v,i)=>$('episode'+i).onclick=()=>{selected=v;dailyUI()})
$('dateChoose').onchange=async e=>{let d=e.target.value,g=daily.find(x=>x.date===d);if(!g){g={date:d,items:await (await fetch('daily/'+d+'.json')).json()};daily.push(g)}selected=g.items[0];dailyUI()}
}
async function refresh(){
try{
let resp=await fetch('daily/dates.json',{cache:'no-store'})
if(!resp.ok)throw Error()
dates=await resp.json()
let d=dates[0];if(d&&currentDate!==d){
let rows=await (await fetch('daily/'+d+'.json',{cache:'no-store'})).json()
if(rows.length!==3)throw Error()
daily=[{date:d,items:rows}];currentDate=d;selected=rows[0];dailyUI()}
}catch{}
}
$('today').onclick=()=>{ep=4;setup();refresh()}
function fromSource(c,v,ids=castIds){
let w=build(c,3,v.title,v.place),cast=s=>roleText(s,ids)
w.e=4;w.source=v
w.cuts.forEach((x,i)=>{let [s,cap,sfx]=v.cuts[i];x.scene=cast(s);x.cap=cast(cap);x.sfx=sfx;x.prompt=[names[c],looks[c],v.place,x.scene,'동일한 얼굴, 눈, 체형과 의상 유지. DSLR 자연광, 9:16 실사, 자막 없음'].join('. ')})
return w
}
function compose(t){
if(ep===4)return fromSource(cat,selected)
if(ep!==3)return build(cat,ep)
let story=$('script').value.trim(),w=build(cat,3,t,$('suggest').value||recommend(cat,t))
if(!story)return w
let lines=story.split(/\n+/).map(v=>v.trim()).filter(Boolean);if(lines.length!==16)lines=parts(story)
w.story=story
const angles=['전경','주인공 표정','앞발 디테일','옆모습','시선이 닿는 곳','낮은 앵글','눈동자 클로즈업','정면']
w.cuts.forEach((x,i)=>{
let a=Math.floor(i*lines.length/16),b=Math.floor((i+1)*lines.length/16),s=lines.slice(a,Math.max(b,a+1)).join(' '),angle=angles[i%8]
x.scene=lines.length===16?s:s+' · '+angle
x.cap=s.match(/[“"](.+?)[”"]/)?.[1]|| (s.length>16?s.slice(0,15)+'…':s)
x.sfx=/달리|뛰/.test(s)?'타다닥':/문|열어/.test(s)?'달칵':/물|비가/.test(s)?'찰랑':/웃/.test(s)?'키득':/놀라/.test(s)?'띠용':['사각','톡','두근','딩'][i%4]
x.prompt=[names[cat],looks[cat],t,angle,x.scene,w.brief.replace(story,''),'9:16 DSLR 실사, 동일한 얼굴과 체형, 글자 없음'].join('. ')
})
return w
}
$('older').onclick=()=>{
openBox('기존 스튜디오 작품','<p>두 마리 이상 선택하면 선택한 조합으로 출연해요. 한 마리만 선택하면 친구 한 마리가 추가돼요. 사진은 기존 시안으로 표시돼요.</p>'+oldStories.map((v,i)=>'<button style="margin:12px 0" class="outline" id="oldstory'+i+'">'+esc(v.title)+'</button>').join('')+'<hr><label>이전 앱에서 저장한 사진 ZIP 또는 제작안 TXT<input type="file" accept=".txt,.zip,text/plain,application/zip" id="txt"></label><small>ZIP은 사진 16장까지, TXT는 제작안만 가져와요. 같은 기기의 기존 작품은 보관함에서도 열 수 있어요.</small>')
oldStories.forEach((v,i)=>$('oldstory'+i).onclick=()=>{let ids=castIds.length>1?castIds:[cat,(cat+1)%5],w=fromSource(cat,v,ids);w.e=3;w.story=w.cuts.map(x=>x.scene).join('\n');createWork(w,ids)})
$('txt').onchange=e=>importPack(e.target.files[0])
}
for(let k of ['tone','place','prop','ending'])$(k).oninput=suggestion
for(let item of past())if(!records.includes(item.title))records.push(item.title)
setup();render();refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
