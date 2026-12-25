const photos={},photo=s=>s==='a1.webp'?'seolhee.webp':photos[s]||s
const plots=[["우주|달나라|화성","별이 보이는 우주선","우주 헬멧","헬멧에 비친 지구가 사실 어항 속 장식이다"],["탐정|도둑|수사","비 오는 골목","돋보기","발자국이 탐정 자신의 뒷발에서 끝난다"],["기차|지하철","기차역 승강장","승차권","표에 찍힌 목적지가 거실 소파다"],["캠핑|캠프","저녁 숲속 야영장","텐트","텐트 안에서 다람쥐가 먼저 체크아웃한다"],["스시|오마카세|초밥","작은 초밥집","나무 접시","초밥이 움직이더니 밥알 아래서 소라게가 나온다"],["피아노|콘서트","작은 공연장","피아노","건반 사이에서 낮잠 자던 생쥐가 마지막 음을 친다"],["야구","야구장","야구공","홈런 공을 관중석의 강아지가 다시 물어온다"],["축구","축구 경기장","축구공","골키퍼가 공을 끌어안고 잠들었다"],["결혼|웨딩","정원 예식장","반지","부케를 받으려고 심판이 등장한다"],["골프|골프장|라운딩","잔디가 반짝이는 골프장","골프공","홀컵 대신 카트의 작은 컵홀더에 공이 들어간다"],["케이크|생일|파티","풍선이 달린 파티룸","케이크","케이크 위의 작은 고양이가 먼저 촛불을 끈다"],["여행|공항|비행기","햇살 가득한 공항 출발층","여행 가방","가방을 열자 둘의 짐 대신 집에서 쓰던 방석 하나만 들어 있다"],["요리|라면|식당|맛집|밥|주방","김이 피어오르는 작은 주방","은색 접시","뚜껑을 열자 생선 모양으로 접은 냅킨 하나만 등장한다"],["바다|해변|수영","파도가 밀려오는 모래사장","조개껍데기","조개껍데기를 쓴 소라게가 횡단보도처럼 그어진 발자국을 건넌다"],["크리스마스|선물|산타","트리 옆 벽난로 앞","선물 상자","상자를 열자 산타 모자를 쓴 장난감 기차가 출발한다"],["회사|직장|회의|출근","아침 햇살이 드는 사무실","노트북","회의 화면에 두 고양이의 꼬리만 크게 잡혀 있다"],["카페|커피|라테","따뜻한 원목 카페","라테 잔","라테 거품으로 만든 얼굴이 두 고양이를 따라 윙크한다"],["눈|스키|겨울","하얀 설원","털모자","눈더미 속에서 모자와 똑같은 색의 토끼 귀가 쏙 올라온다"],["공연|노래|음악|춤","조명 아래 작은 무대","마이크","마이크에서 두 고양이의 골골송이 울려 퍼진다"],["운동|헬스|다이어트","통유리 운동실","덤벨","덤벨을 들어 올리자 풍선처럼 천장까지 떠오른다"]]
function idea(){
let t=$('topic').value,hit=plots.find(v=>new RegExp(v[0]).test(t))
return hit||['','자연광이 드는 실내','작은 상자','카메라가 멀어지자 촬영장이 드러난다']
}
let variant=0
function twist(){
if($('script').value.trim())return toast('직접 쓴 스토리는 결말 입력란에서 수정해 줘.')
let [,place,prop,ending]=idea()
$('ending').value=[ending.replaceAll('두 고양이','주인공'),prop+' 뒤로 똑같은 물건이 한가득 쏟아진다.',prop+' 안에서 간식 타이머가 울린다.'][variant++%3]
suggestion()
}
function options(){
return {place:$('place').value.trim(),prop:$('prop').value.trim(),ending:$('ending').value.trim(),tone:$('tone').value}
}
function fillOptions(v={}){
for(let k of ['place','prop','ending','tone'])$(k).value=v[k]||''
}
function direct(w){
let o=options();w.options=o
let note=[o.tone,o.place,o.prop].filter(Boolean).join(' · ')
w.cuts.forEach((x,i)=>{
 if(!w.story&&o.prop&&[2,8,10].includes(i))x.scene=o.prop+'에 초점. '+x.scene
 if(o.ending&&i>=14){
 x.scene=i===14?'마지막 반전 직전, 시선이 한곳에 모인다':o.ending
 x.cap=i===14?'잠깐…':'이게 왜 여기서?';x.sfx=i===14?'두근':'띠용'
 }
 if(o.ending||note)x.prompt=[looks[w.c],names[w.c],note,w.topic,x.scene,'실사 세로 9:16, 동일한 외형, 글자 없음'].join('. ')
})
if(o.ending&&w.brief.includes('녹화'))w.brief=[w.topic,note,'마지막 장면 '+o.ending].join('. ')
return w
}
function area(x){
let el=$('shot'),start
function draw(){el.querySelector('.rect')?.remove();if(!x.box)return
let [l,t,r,b]=x.box;let rect=document.createElement('div');rect.className='rect'
Object.assign(rect.style,{left:l+'%',top:t+'%',width:(r-l)+'%',height:(b-t)+'%'});el.append(rect)}
function pos(e){let b=el.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height].map(v=>Math.min(100,Math.max(0,Math.round(100*v))))}
el.onpointerdown=e=>{start=pos(e);el.setPointerCapture(e.pointerId)}
el.onpointermove=e=>{if(!start)return;let [a,b]=start,[c,d]=pos(e);x.box=[Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)];draw()}
el.onpointerup=el.onpointercancel=()=>{start=null;if(x.box&&(x.box[2]-x.box[0]<3||x.box[3]-x.box[1]<3))delete x.box;draw()}
$('clearBox').onclick=()=>{delete x.box;draw()};draw()
}
function rangeText(x){return x.box?'\n수정 영역 (좌측 상단 기준 %) '+x.box.join(', ')+' · 좌, 상, 우, 하 순서. 영역 밖은 유지.':''}
function plan(w){return [w.title,...w.cuts.map((x,i)=>num(i)+'　'+timing(i).replace(' – ','–')+'　·　'+x.sfx+'\n'+x.prompt+'\n장면 '+x.scene+'\n자막 '+x.cap+(x.comment||x.box?'\n[부분 수정]\n'+x.comment+rangeText(x):''))].join('\n\n')}
function download(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function saveZip(files){
const encoder=new TextEncoder(),parts=[],entries=[];let offset=0
 function le(n,len=4){return Array.from({length:len},(_,j)=>n>>>(8*j)&255)}
 function add(name,data){
 let crc=-1;for(let x of data){crc^=x;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 let title=encoder.encode(name),meta=[20,0,0,0,0,0,0,0,33,0,...le(~crc),...le(data.length),...le(data.length),...le(title.length,2),0,0]
 let hd=new Uint8Array([80,75,3,4,...meta,...title]);parts.push(hd,data)
 entries.push(new Uint8Array([80,75,1,2,20,0,...meta,...Array(10).fill(0),...le(offset),...title]));offset+=hd.length+data.length
 }
 
for(let [name,bytes] of files)add(name,bytes)
let end=new Uint8Array([80,75,5,6,0,0,0,0,...le(entries.length,2),...le(entries.length,2),...le(entries.reduce((s,v)=>s+v.length,0)),...le(offset),0,0])
 
return new Blob([...parts,...entries,end],{type:'application/zip'})
}
async function exportAll(){
let w=p,btn=$('zip');btn.disabled=true
try{
let files=[],can=document.createElement('canvas');can.width=720;can.height=1280
for(let [i,x] of w.cuts.entries()){
btn.textContent='준비 중 '+num(i)+' / 16'
let im=new Image();im.src=photo(x.src);await im.decode()
let ctx=can.getContext('2d');ctx.filter=style(x).split('filter:')[1]
ctx.drawImage(im,360*(1-x.zoom),640*(1-x.zoom),720*x.zoom,1280*x.zoom)
let blob=await new Promise(r=>can.toBlob(r,'image/jpeg',.93))
files.push(['Cat_'+num(i)+'.jpg',new Uint8Array(await blob.arrayBuffer())])
}
let enc=new TextEncoder();files.push(['storyboard.txt',enc.encode('\ufeff'+plan(w))])
files.push(['studio.json',enc.encode(JSON.stringify({title:w.title,cast:w.cast||[w.c],cuts:w.cuts.map(({scene,cap,sfx,prompt,comment,box})=>({scene,cap,sfx,prompt,comment,box}))}))])
download(saveZip(files),'MY_CAT_STUDIO_'+w.title+'.zip')
}catch{toast('사진을 확인하고 다시 시도해 줘')}finally{btn.disabled=false;btn.textContent='16컷 ZIP 저장'}
}
function toolbox(){
openBox('제작 도구','<h3>내보내기</h3><div class="row"><button class="purple" id="zip">16컷 ZIP 저장</button><button class="outline" id="txtOut">제작안 TXT</button></div><small>사진 16장과 자막, 효과음, 수정 지시를 묶어서 저장해요.</small><h3>프롬프트 복사</h3><div class="row">'+[0,4,8,12].map(i=>'<button class="outline" onclick="batch('+i+')">'+num(i)+'–'+num(i+3)+'컷</button>').join('')+'<button class="outline" onclick="copyPlan()">전체 복사</button></div><hr><div class="row"><button class="outline" onclick="sheet()">4×4 사진 교체</button><button class="outline" onclick="$(\'older\').click()">기존 작품 가져오기</button></div><a href="classic.html" target="_blank" rel="noopener">이전 제작실 열기</a>')
$('zip').onclick=exportAll;$('txtOut').onclick=()=>download(new Blob(['\ufeff'+plan(p)],{type:'text/plain;charset=utf-8'}),p.title+'.txt')
}
function batch(i){copy('연속 장면을 각각 독립된 세로 9:16 사진으로 제작.\n'+p.cuts.slice(i,i+4).map((x,j)=>num(i+j)+' '+full(x)).join('\n'))}
function unzip(buffer){
let view=new DataView(buffer),files={},n=0
while(n+30<buffer.byteLength&&view.getUint32(n,true)===0x04034b50){
if(view.getUint16(n+8,true)!==0)throw Error()
let len=view.getUint32(n+18,true),size=view.getUint16(n+26,true),name=new TextDecoder().decode(new Uint8Array(buffer,n+30,size))
n+=30+size+view.getUint16(n+28,true)
if(n+len>buffer.byteLength)throw Error()
if(/^(Cat_\d\d\.(jpg|webp|png)|storyboard\.txt|studio\.json)$/i.test(name))files[name]=new Uint8Array(buffer,n,len)
n+=len}
return files
}
function parseText(text){
text=text.replaceAll('\r','').replaceAll('구찌','모찌')
let r=[...text.matchAll(/^(\d{2})[　 ]+[\d.]+\s*[–-]\s*[\d.]+초\s*·[ \u3000]*(.*)$/gm)]
if(r.length!==16||r.some((m,i)=>+m[1]!==i+1))throw Error()
let t=text.split('\n')[0],ids=names.map((_,j)=>j).filter(j=>text.includes(names[j])).sort((a,b)=>text.indexOf(names[a])-text.indexOf(names[b])).slice(0,3)
if(!ids.length)ids=[cat]
let w=build(ids[0],3,t);w.title=t;w.cast=ids
w.cuts.forEach((x,i)=>{let [pr,comment='']=text.slice(r[i].index+r[i][0].length,r[i+1]?.index).trim().split('[부분 수정]');let [prompt,rest]=pr.split('\n장면 '),[scene,cap='']=(rest||prompt).split('\n자막 ');Object.assign(x,{prompt:prompt.trim(),scene:scene.trim(),comment:comment.trim(),sfx:r[i][2],cap:cap.trim()})})
return w
}
async function importPack(f){
if(!f)return
try{
if(f.size>90000000)throw Error()
let zip=/\.zip$/i.test(f.name),files=zip?unzip(await f.arrayBuffer()):null,dec=new TextDecoder()
let w=parseText(zip?dec.decode(files['storyboard.txt']):await f.text())
if(zip){
if(files['studio.json']){
let data=JSON.parse(dec.decode(files['studio.json']))
if(data.cast.length>0&&data.cast.length<=3&&data.cast.every(c=>Number.isInteger(c)&&c>=0&&c<=4))w.cast=data.cast
w.c=w.cast[0]
w.cuts.forEach((x,i)=>{let d=data.cuts[i];for(let k of ['scene','cap','sfx','prompt','comment'])if(typeof d[k]==='string')x[k]=d[k];if(Array.isArray(d.box)&&d.box.length===4&&d.box.every(Number.isFinite))x.box=d.box})
}
for(let [i,x] of w.cuts.entries()){
let key=Object.keys(files).find(k=>k.startsWith('Cat_'+num(i)+'.'));if(!key)throw Error()
x.src=(await readPhoto(new Blob([files[key]]),1))[0];x.light=x.zoom=1;x.tone=0
}
w.imported=true
}else await composePhotos(w)
w.story=w.cuts.map(x=>x.scene).join('\n');loadWork(w);remember(w.topic);toast('가져오기 완료 · 저장을 눌러 보관해 줘')
}catch{toast('기존 캣스튜디오에서 내보낸 원본 ZIP이나 TXT를 선택해 줘.')}}
function loadWork(w){
p=w;cat=w.c;castIds=w.cast?.slice()||[cat];ep=w.e;if(ep===4)selected=w.source
fillOptions(w.options)
if(ep===3){$('script').value=w.story||'';$('topic').value=w.topic;$('suggest').value=w.brief}
modal.close();showResult()
}
function past(){try{return JSON.parse(localStorage.getItem('mycat.projects.v1')||'[]').filter(v=>v.cast?.length&&v.cuts?.length===16)}catch{return []}}
async function restoreOld(d){
let ids=d.cast,w=build(ids[0],3,d.title,d.recommendation||'');w.title=d.title;w.cast=ids;w.story=d.cuts.join('\n')
w.cuts.forEach((x,i)=>{let edit=d.edits?.[i];Object.assign(x,{scene:d.cuts[i],prompt:[d.place,groupName(ids),d.cuts[i],d.note,'DSLR 9:16 실사'].join(' · '),cap:'',sfx:d.sounds?.[i]||'',comment:edit?.text||'',box:edit?.rect})})
await composePhotos(w)
let count=0
try{let old=await new Promise((ok,no)=>{let r=indexedDB.open('my-cat-ai-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('shots');r.onsuccess=()=>ok(r.result);r.onerror=no})
let st=old.transaction('shots').objectStore('shots')
await Promise.all(w.cuts.map((x,i)=>new Promise(ok=>{let r=st.get(JSON.stringify([d.title,d.cast,d.note,d.place,d.recommendation||'',d.cuts[i],i]));r.onsuccess=()=>{if(/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(r.result)){x.src=r.result;count++}ok()};r.onerror=ok})));old.close()}catch{}
if(count===16)w.imported=true
loadWork(w);toast('기존 제작안 복원 · 기기 사진 '+count+'장, 나머지는 시안')
}
