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
 b.textContent=count===16?'실사풍 16장 완성':active===entry?'실사풍 생성 중…':count?'남은 '+(16-count)+'장 이어 만들기':'내 기기에서 AI 실사풍 16장 만들기'
 }
 for(let el of document.querySelectorAll('.aiStop'))el.hidden=!enabled&&!active
 report((entry.note||(enabled?'자동 생성 켜짐 · 에피소드 선택 시 시작':'기본 미리보기는 바로 사용할 수 있어요.'))+(entry.temp?' · 기기에 저장하지 못했어요. ZIP으로 받아 주세요.':''))
}
function updateView(){
 const d=currentDraft();if(!d){report('고양이 두 마리와 주제를 선택해 주세요.');return}
 const item=getShots(d);refresh(item);item.ready.then(()=>refresh(item))
}
function cancelAI(){
 clearTimeout(delay);consent=false;enabled=false
 if(active){active.note='중지했어요. 진행 중인 다운로드나 한 장은 마무리될 수 있어요.';active=null}
 updateView()
 report('자동 생성 꺼짐 · 현재 다운로드나 한 장은 끝날 수 있어요.')
}
function selectionChanged(auto){
 clearTimeout(delay)
 const d=currentDraft()
 if(active&&(!d||identity(d)!==active.key)){active.note='선택이 바뀌어 중지했어요.';active=null}
 updateView()
 if(auto&&d&&enabled&&!freeMode&&pageNo===0)delay=setTimeout(()=>runAI(true),1000)
}
const localModel='prism-ml/bonsai-image-ternary-4B-mlx-2bit'
const catTraits=['a fluffy white Persian male with blue eyes and navy knit','a fluffy cream longhaired Siamese with round wide face, large sapphire blue eyes, dark forehead stripes, seal brown mask, dark ears and paws, short plump limbs and fluffy brown tail, black striped athletic tank, black joggers and white sneakers','an orange tabby in a teal polo shirt','a short-legged calico Munchkin in yellow vest','a silver gray tabby in burgundy knit']
let diffusion,pipe,queue=Promise.resolve()
async function localShot(d,i,entry){
 if(active!==entry||!enabled)return
 const prompt=['Single photorealistic portrait DSLR still, realistic clothed cats with natural paws and fur. No text, brands, borders or panels.',d.cast.map(k=>names[k]+' is '+catTraits[k]).join('; '),'Action: '+d.cuts[i],'Location: '+d.place,angles[i],d.title,d.note].filter(Boolean).join('\n')
 const {images}=await pipe({prompt,width:576,height:1024,num_inference_steps:4,generator:new diffusion.Generator().manual_seed(130+d.cast[0]*10+d.cast[1]+i)})
 const im=await createImageBitmap(await images[0].toBlob())
 const c=document.createElement('canvas');c.width=576;c.height=1024;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
 return c.toDataURL('image/jpeg',.93)
}
async function runAI(auto=false){
 clearTimeout(delay)
 const d=structuredClone(currentDraft());if(!d)return report('고양이 두 마리와 주제를 선택해 주세요.')
 const item=getShots(d)
 if(item.pending||item.pics.every(Boolean)||(auto&&!enabled))return
 if(!navigator.gpu){item.note='이 브라우저에서는 WebGPU를 사용할 수 없어요. 기본 16컷과 프롬프트를 이용하거나 WebGPU 지원 PC에서 열어 주세요.';refresh(item);return}
 if(!enabled&&!confirm('내 기기에서 무료 AI 생성을 켤까요? 처음에는 모델 약 3.9GB를 받아요. 데이터 요금이 없는 Wi-Fi와 충분한 저장 공간이 필요해요. 에피소드를 바꾸면 자동 생성되고 자유 주제는 버튼으로 시작해요.'))return
 active=item;item.pending=true;enabled=true
 try{
 item.note='브라우저와 GPU 확인 중…';refresh(item);await item.ready
 if(item.pics.every(Boolean)){item.note='16장 완성';return}
 diffusion??=await import('https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.1')
 if(!pipe){
 const status=await diffusion.DiffusionPipeline.checkAvailability(localModel)
 if(!status.ok)throw Error('GPU')
 if(active!==item)return
 item.note='모델 준비 중 · 최초 약 3.9GB, 이 창을 열어 두세요.';refresh(item)
 const task=queue.then(async()=>{if(!pipe&&active===item)pipe=await diffusion.DiffusionPipeline.from_pretrained(localModel)})
 queue=task.catch(()=>{});await task
 }
 for(let i=0;i<16;i++){
 if(active!==item||!enabled)return
 if(item.pics[i])continue
 item.note=(i+1)+'/16 · 기기에서 생성 중…';refresh(item)
 const task=queue.then(()=>localShot(d,i,item));queue=task.catch(()=>{})
 const pic=await task;if(!pic)return
 item.pics[i]=pic
 try{await disk(item.ids[i],pic)}catch{item.temp=true}
 refresh(item)
 }
 item.note='16장 완성 · 제작안에서 ZIP으로 저장하세요.'
 }catch(e){
 item.note=e.message==='GPU'?'이 GPU에서 모델을 실행할 수 없어요. WebGPU 지원 PC를 이용해 주세요.':'모델 실행 중단 · Wi-Fi와 GPU 메모리, 저장 공간을 확인해 주세요. 완성된 컷은 유지돼요.'
 if(active===item)enabled=false
 }finally{item.pending=false;if(active===item)active=null;refresh(item)}
}
let variant=0
function freeDraft(){
 const raw=$('topic').value.trim()
 if(!raw||chosen.length!==2)return null
 const tone=$('tone').value, memo=$('idea').value.trim()
 const beats=raw.split(/\n+|[→]|(?<=[.!?。])\s+/).map(s=>s.trim()).filter(Boolean)
 const title=beats[0].length>65?beats[0].slice(0,64)+'…':beats[0]
 const [a,b]=chosen.map(k=>names[k])
 const plot=[
 [/우주|달나라|화성/,'🚀','별이 보이는 우주선','우주 헬멧','헬멧에 비친 지구가 사실 어항 속 장식이다'],
 [/탐정|도둑|수사/,'🔎','비 오는 골목','돋보기','발자국이 탐정 자신의 뒷발에서 끝난다'],
 [/기차|지하철/,'🚆','기차역 승강장','승차권','표에 찍힌 목적지가 거실 소파다'],
 [/캠핑|캠프/,'⛺','저녁 숲속 야영장','텐트','텐트 안에서 다람쥐가 먼저 체크아웃한다'],
 [/스시|오마카세|초밥/,'🍣','작은 초밥집','나무 접시','초밥이 움직이더니 밥알 아래서 소라게가 나온다'],
 [/피아노|콘서트/,'🎹','작은 공연장','피아노','건반 사이에서 낮잠 자던 생쥐가 마지막 음을 친다'],
 [/야구/,'⚾','야구장','야구공','홈런 공을 관중석의 강아지가 다시 물어온다'],
 [/축구/,'⚽','축구 경기장','축구공','골키퍼가 공을 끌어안고 잠들었다'],
 [/결혼|웨딩/,'💍','정원 예식장','반지','부케를 받으려고 심판이 등장한다'],
 [/골프|골프장|라운딩/,'⛳','잔디가 반짝이는 골프장','골프공','홀컵 대신 카트의 작은 컵홀더에 공이 들어간다'],
 [/케이크|생일|파티/,'🎂','풍선이 달린 파티룸','케이크','케이크 위의 작은 고양이가 먼저 촛불을 끈다'],
 [/여행|공항|비행기/,'✈️','햇살 가득한 공항 출발층','여행 가방','가방을 열자 둘의 짐 대신 집에서 쓰던 방석 하나만 들어 있다'],
 [/요리|라면|식당|맛집|밥|주방/,'🍜','김이 피어오르는 작은 주방','은색 접시','뚜껑을 열자 생선 모양으로 접은 냅킨 하나만 등장한다'],
 [/바다|해변|수영/,'🌊','파도가 밀려오는 모래사장','조개껍데기','조개껍데기를 쓴 소라게가 횡단보도처럼 그어진 발자국을 건넌다'],
 [/크리스마스|선물|산타/,'🎁','트리 옆 벽난로 앞','선물 상자','상자를 열자 산타 모자를 쓴 장난감 기차가 출발한다'],
 [/회사|직장|회의|출근/,'💻','아침 햇살이 드는 사무실','노트북','회의 화면에 두 고양이의 꼬리만 크게 잡혀 있다'],
 [/카페|커피|라테/,'☕','따뜻한 원목 카페','라테 잔','라테 거품으로 만든 얼굴이 두 고양이를 따라 윙크한다'],
 [/눈|스키|겨울/,'⛄','하얀 설원','털모자','눈더미 속에서 모자와 똑같은 색의 토끼 귀가 쏙 올라온다'],
 [/공연|노래|음악|춤/,'🎤','조명 아래 작은 무대','마이크','마이크에서 두 고양이의 골골송이 울려 퍼진다'],
 [/운동|헬스|다이어트/,'🏋️','통유리 운동실','덤벨','덤벨을 들어 올리자 풍선처럼 천장까지 떠오른다']
 ].find(x=>x[0].test(raw))
 const place=$('setting').value.trim()||plot?.[2]||'첫 장면의 장소를 끝까지 유지'
 const prop=$('prop').value.trim()||plot?.[3]||'사건의 단서'
 const endings=[plot?.[4]||'화면이 넓어지면서 두 고양이가 같은 장면을 연습하던 리허설 현장이 드러난다',b+'의 꼬리 끝에 첫 장면의 단서가 매달려 있다',a+'의 모습을 그대로 흉내 내는 새끼 고양이가 뒤에서 한 발 늦게 등장한다']
 const explicit=$('ending').value.trim()
 const twist=explicit||(beats.length>1?beats.at(-1):endings[variant%3])
 const middle=beats.slice(1,-1)
 if(beats.length===1&&plot){
 const byTheme={
 '🚀':['발끝이 바닥에서 천천히 떠오른다','둥둥 떠가는 소품을 두 앞발로 쫓는다','창밖 지구가 한 바퀴 돌아간다'],
 '⛳':['공 뒤에 서서 홀까지의 경사를 읽는다','퍼터가 공의 한가운데를 톡 친다','홀 가장자리를 스친 공이 예상 밖으로 휘어진다'],
 '☕':['우유 거품이 잔 위에 동그랗게 쌓인다','주전자를 기울여 고양이 귀 모양을 만든다','완성한 라테 두 잔을 심사대에 올린다'],
 '✈️':['출발 전광판 앞에서 표를 꺼낸다','체크인 저울이 크게 흔들린다','여행 가방 지퍼가 저절로 열린다'],
 '🎂':['초를 세어 보다가 이상한 점을 발견한다','조명이 꺼지고 작은 불꽃만 남는다','초를 향해 두 고양이가 동시에 숨을 들이쉰다'],
 '🍜':['준비한 재료를 냄비에 넣는다','끓는 냄비 위로 김이 피어오른다','완성된 요리의 뚜껑을 조심스레 연다'],
 '💻':['노트북을 열자 화상 회의가 시작된다','카메라가 켜진 줄 모르고 자리를 바꾼다','동료들이 일제히 화면 가까이 다가온다'],
 '🎤':['객석의 불이 꺼지고 무대에 조명이 켜진다','무대 정중앙으로 걸어 나간다','스피커에서 뜻밖의 소리가 울리기 시작한다'],
 '🌊':['모래 위로 밀려온 거품을 살핀다','파도가 빠지면서 조개가 모습을 드러낸다','한 줄로 이어진 작은 발자국이 바다로 향한다']}
 middle.push(...(byTheme[plot[1]]||[]))
 }
 const actions=[a+'의 시선이 한곳에 멈춘다',b+'도 같은 방향을 바라본다',a+'의 앞발이 천천히 화면 안으로 들어온다',b+'의 귀가 작은 소리를 따라 돌아간다','둘이 동시에 멈춰 눈빛을 주고받는다',a+'의 어깨 너머로 상황을 보여준다',b+'가 문제의 지점을 살핀다','둘의 시선이 엇갈린다',a+'가 갑자기 뒤를 돌아본다',b+'가 뒤늦게 눈치챈다','두 고양이 사이로 단서가 보인다']
 const ending=tone==='미스터리'?['한 박자 늦게 같은 소리가 또 들린다','두 고양이가 동시에 렌즈를 응시한다']:tone==='따뜻한 우정'?['둘이 조심스레 앞발을 맞댄다','이마를 맞댄 채 나란히 미소 짓는다']:[b+'가 입을 벌린 채 굳는다',a+'가 아무 일도 없었다는 듯 앞발을 핥는다']
 const cuts=[prop+' 클로즈업 · '+beats[0],a+'와 '+b+'의 두 마리 전경 · '+beats[0],...actions,twist,...ending]
 if(middle.length){
 for(let j=0;j<11;j++){
 const start=Math.floor(j*middle.length/11),end=Math.max(start+1,Math.floor((j+1)*middle.length/11))
 cuts[j+2]=middle.slice(start,end).join(' → ')+' · '+actions[j]
 }
 }else for(let j=2;j<13;j++)cuts[j]=(j%3===0?prop:beats[0])+' · '+actions[j]
 if(explicit&&beats.length>1)cuts[12]=beats.at(-1)
 if(beats.length===16){cuts.splice(0,16,...beats);if(explicit)cuts[15]=explicit}
 const note=[tone,'주요 소품 '+prop,memo].filter(Boolean).join(' · ')
 const rec=['15초 '+tone+' 쇼츠를 세로 9:16 실사풍 사진 16장으로 만들어 줘.',raw,chosen.map(k=>names[k]+' — '+looks[k]).join('\n'),'장소 · '+place,'소품 · '+prop,'도입 · '+cuts[0],'반전과 결말 · '+(beats.length===16&&!explicit?cuts[15]:twist),memo,'장면 순서와 고양이 외형을 유지해 줘. 자연광 DSLR 사진, 컷마다 한 장씩. 글자·상표·분할 화면 제외.'].filter(Boolean).join('\n')
 return {id:Date.now(),title,place,note,cast:[...chosen],cuts,sounds:'두둥|발소리|톡|뿅|딩|사각|슥|푹|틱|휘익|사락|정적|숨소리|짠|피식|딩동'.split('|'),icon:plot?.[1]||'✨',recommendation:rec}
}
function nextTwist(){
 if(!$('topic').value.trim())return $('topic').focus()
 if($('ending').value.trim()||$('topic').value.trim().split(/\n+|[→]|(?<=[.!?。])\s+/).length>1)return msg('직접 쓴 결말을 우선해요. 결말은 입력칸에서 바꿔 주세요.')
 variant=(variant+1)%3;schedule()
}
function batch(start){
 const intro=[cur.recommendation||cur.title,'다음 네 장면만 각각 독립 이미지로 제작해 줘.'].join('\n')
 copy(intro+'\n'+cur.cuts.slice(start,start+4).map((_,j)=>line(start+j)+'\n'+promptFor(start+j)+'\n'+revision(start+j)).join('\n'))
}
