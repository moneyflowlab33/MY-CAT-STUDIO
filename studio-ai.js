'use strict'
const aiStore=new Map(), waits=new Map()
let consent=false,enabled=false, active=null, delay, pageNo=0, dbPromise, paused=false
function dbOpen(){
 if(!dbPromise)dbPromise=new Promise((ok,no)=>{
 const req=indexedDB.open('my-cat-ai-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('shots')
 req.onsuccess=()=>ok(req.result)
 req.onerror=()=>no(req.error)
 })
 return dbPromise
}
async function disk(key,value){
 const db=await dbOpen()
 return new Promise((ok,no)=>{
 const tx=db.transaction('shots',value?'readwrite':'readonly'),st=tx.objectStore('shots')
 const request=value?st.put(value,key):st.get(key)
 tx.oncomplete=()=>ok(request.result);tx.onabort=()=>no(tx.error)
 })
}
function identity(d){return JSON.stringify([d.title,d.cast,d.note,d.place,d.cuts,d.recommendation||''])}
function getShots(d){
 const key=identity(d)
 if(!aiStore.has(key)){if(aiStore.size>=5)for(let [k,t] of aiStore)if(!t.pending){aiStore.delete(k);break}
 const item={key,ids:d.cuts.map((s,i)=>JSON.stringify([d.title,d.cast,d.note,d.place,d.recommendation||'',s,i])),pics:Array(16).fill(null),note:'',pending:false}
 aiStore.set(key,item)
 item.ready=Promise.all(item.pics.map(async(_,i)=>{try{item.pics[i]??=await disk(item.ids[i])}catch{item.temp=true}}))
 }
 return aiStore.get(key)
}
function currentDraft(){return pageNo===0?draft():pageNo===3?cur:null}
function report(message){for(let el of document.querySelectorAll('.aiMsg'))el.textContent=message}
function refresh(entry){
 const d=currentDraft();if(!d||entry.key!==identity(d))return
 const quick=pageNo===0,count=entry.pics.filter(Boolean).length
 const nodes=document.querySelectorAll(quick?'#quick img':'#grid16 img')
 entry.pics.forEach((v,i)=>{
 if(!v||!nodes[i])return
 const list=quick?[nodes[i]]:[nodes[i],$('art'+i)]
 for(let node of list)if(node&&node.src!==v){node.src=v;node.dataset.live='1';node.alt=(i+1)+'컷 AI 실사풍'}
 })
 if(count)$(quick?'modeNote':'format').textContent='AI 실사풍 '+count+'/16장'+(count<16?' · 나머지는 '+(photoMode(d)?'기존 사진':'구도용 일러스트'):' · '+d.cast.map(k=>names[k]).join(' × '))
 for(let b of document.querySelectorAll('.aiStart')){
 b.disabled=active===entry||count===16
 b.textContent=count===16?'실사풍 16장 완성':!enabled?(window.puter&&!puter.auth.isSignedIn()?'Puter 로그인 후 시작':'Puter 연결하고 실사풍 16장 만들기'):active===entry?'실사풍 생성 중…':count?'남은 '+(16-count)+'장 이어 만들기':'실사풍 16장 만들기'
 }
 for(let el of document.querySelectorAll('.aiStop'))el.hidden=!enabled&&!active
 report((entry.note||(enabled?'자동 생성 켜짐 · 에피소드 선택 시 시작':'로그인 전에는 기기에서 미리보기만 제공해요.'))+(entry.temp?' · 기기에 저장하지 못했어요. ZIP으로 받아 주세요.':''))
}
function updateView(){
 const d=currentDraft();if(!d){report('고양이 두 마리와 주제를 선택해 주세요.');return}
 const item=getShots(d);refresh(item);item.ready.then(()=>refresh(item))
}
function cancelAI(){
 clearTimeout(delay);consent=false;enabled=false
 if(active){active.note='중지했어요. 전송된 한 장은 처리될 수 있어요.';active=null}
 updateView()
 report('자동 생성 꺼짐 · 이미 요청한 장면은 처리될 수 있어요.')
}
function selectionChanged(auto){
 clearTimeout(delay)
 const d=currentDraft()
 if(active&&(!d||identity(d)!==active.key)){active.note='선택이 바뀌어 중지했어요.';active=null}
 updateView()
 if(auto&&d&&enabled&&!freeMode&&pageNo===0)delay=setTimeout(()=>runAI(true),1000)
}
function loadPuter(){
 if(window.puter)return Promise.resolve()
 return new Promise((ok,no)=>{
 const tag=document.createElement('script');tag.src='https://js.puter.com/v2/'
 const t=setTimeout(()=>no(Error('sdk')),18000)
 tag.onload=()=>{clearTimeout(t);window.puter?ok():no(Error('sdk'))}
 tag.onerror=()=>{clearTimeout(t);tag.remove();no(Error('sdk'))}
 document.head.append(tag)
 })
}
async function connect(){
 if(!window.puter){
 report('Puter 연결 준비 중…')
 await loadPuter()
 if(!puter.auth.isSignedIn()){report('준비됐어요. 위 버튼을 한 번 더 눌러 Puter에 로그인해 주세요.');return false}
 }
 if(!puter.auth.isSignedIn())await puter.auth.signIn()
 if(!puter.auth.isSignedIn())return false
 return true
}
async function photoCanvas(src){
 const im=new Image();if(/^https?:/.test(src))im.crossOrigin='anonymous'
 im.src=src;await im.decode();return im
}
async function pairRef(d){
 const c=document.createElement('canvas');c.width=648;c.height=576
 const ctx=c.getContext('2d')
 for(const [i,k] of d.cast.entries())ctx.drawImage(await photoCanvas(window['cat'+k][1]),324*i,0,324,576)
 return c.toDataURL('image/jpeg',.91)
}
const catDesc=['white fluffy male Persian blue eyes navy sweater','cream seal point Siamese blue eyes ivory cardigan','orange tabby teal polo','calico munchkin short legs yellow vest','silver grey tabby green eyes burgundy knit']
async function generate(d,i,reference){
 const usage=await puter.auth.getMonthlyUsage()
 if(!(usage?.allowanceInfo?.remaining>0))throw Error('quota')
 if(!enabled||active?.key!==identity(d))throw Error('stop')
 const prompt=['Create ONE photorealistic DSLR vertical still. The attached photo is a character identity guide ONLY. Completely replace the background and pose. Do not create a diptych, grid or text. Preserve the faces, coat patterns and clothing. Natural feline paws. No humans or logos.',
 d.cast.map((k,j)=>(j?'Right':'Left')+' reference '+names[k]+' = '+catDesc[k]).join('. '),
 'Story: '+d.title,'Location: '+d.place,'Direction: '+d.note,'Shot '+(i+1)+' of 16. Depict this action now: '+d.cuts[i],angles[i],'One unified cinematic 9:16 composition.'].join('\n')
 const output=await puter.ai.txt2img(prompt,{model:'@cf/black-forest-labs/flux-2-klein-4b',provider:'cloudflare',width:576,height:1024,input_images:[reference]})
 if(!output?.src)throw Error('image')
 try{
 const im=await photoCanvas(output.src),c=document.createElement('canvas')
 c.width=576;c.height=1024
 const s=Math.max(c.width/im.width,c.height/im.height)
 c.getContext('2d').drawImage(im,(c.width-im.width*s)/2,(c.height-im.height*s)/2,im.width*s,im.height*s)
 return c.toDataURL('image/jpeg',.93)
 }finally{if(output.src.startsWith('blob:'))URL.revokeObjectURL(output.src)}
}
async function runAI(auto=false){
 clearTimeout(delay)
 const d=structuredClone(currentDraft());if(!d)return report('고양이 두 마리와 이야기를 먼저 선택해 주세요.')
 const item=getShots(d)
 if(active===item||item.pending||item.pics.every(Boolean))return
 if(auto&&!enabled)return
 if(!enabled&&!consent&&!confirm('Puter를 연결할까요? 로그인 후 현재 주제와 이후 선택하는 에피소드마다 최대 16회 요청해요. 장면 설명, 연출 메모와 스튜디오 고양이 사진이 Puter와 생성 제공사로 전송돼요. 월 제공량과 구매 크레딧이 소진될 수 있어요. 무료 이용은 유료 크레딧이 없는 무료 계정으로 진행해 주세요.'))return
 consent=true;item.pending=true
 try{
 if(!enabled){
 if(!await connect()){item.note='Puter 로그인 후 시작을 눌러 주세요.';return}
 if(!currentDraft()||identity(currentDraft())!==item.key)return
 enabled=true
 }
 active=item;item.note='저장한 이미지 확인 중…';refresh(item)
 await item.ready
 if(item.pics.every(Boolean)){item.note='16장 완성';return}
 const reference=await pairRef(d)
 for(let i=0;i<16;i++){
 if(active!==item||!enabled)return
 if(item.pics[i])continue
 item.note=(i+1)+'번째 장면 촬영 중 · 이 창을 열어 두세요.';refresh(item)
 const key=item.ids[i]
 if(!waits.has(key))waits.set(key,generate(d,i,reference).finally(()=>waits.delete(key)))
 item.pics[i]=await waits.get(key)
 try{await disk(key,item.pics[i])}catch{item.temp=true}
 refresh(item)
 }
 item.note='실사풍 16장 완성 · 제작안에서 ZIP으로 저장할 수 있어요.'
 }catch(e){
 if(e?.message==='stop')return
 const reason=String(e?.error?.message||e?.code||e?.message||e)
 item.note=/quota|402|insufficient|allowance|credit/i.test(reason)?'사용 가능량이 부족하거나 확인되지 않아 멈췄어요. Puter 잔여량을 확인해 주세요.':/sdk/.test(reason)?'Puter 연결 실패 · 인터넷과 콘텐츠 차단 설정을 확인해 주세요.':/auth|popup|login|sign.in/i.test(reason)?'로그인이 필요해요. 팝업을 허용하고 다시 눌러 주세요.':/429|rate.limit/i.test(reason)?'요청이 몰렸어요. 잠시 뒤 남은 컷만 이어 만들어 주세요.':'생성이 중단됐어요. 로그인과 모델 사용 가능 여부를 확인한 뒤 다시 시도해 주세요.'
 if(active===item){enabled=false;consent=false}
 }finally{
 item.pending=false
 if(active===item)active=null
 if(item.note||enabled)refresh(item)
 }
}
