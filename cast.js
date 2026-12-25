let castIds=[0]
const groupName=ids=>ids.map(i=>names[i]).join(' · ')
function selectCast(i){
if(castIds.includes(i)){
 if(castIds.length===1)return toast('주인공은 한 마리 이상 선택해 줘.')
 castIds=castIds.filter(n=>n!==i)
}else{
 if(castIds.length===3)return toast('최대 3마리까지 가능해. 선택한 고양이를 누르면 빠져.')
 castIds.push(i)
}
cat=castIds[0]
setup();suggestion()
}
function castButtons(){
$('castCount').textContent=castIds.length+' / 3마리'
$('cats').innerHTML=names.map((n,i)=>{
let pos=castIds.indexOf(i)+1
return '<button aria-label="'+n+'" aria-pressed="'+!!pos+'" data-order="'+pos+'" title="'+looks[i]+'" class="'+(pos?'sel':'')+'" onclick="selectCast('+i+')"><div class="avatar" style="background-image:url('+photo('a'+i+'.webp')+')"></div>'+n+'</button>'
}).join('')
$('castHelp').textContent=castIds.length===1?'친구를 더 눌러 함께 출연시켜 보세요.':castIds.map((c,i)=>'ABC'[i]+' '+names[c]).join('  ·  ')+'  —  다시 누르면 해제'
}
function roleText(s,ids){
return s.replace(/(?<![a-zA-Z])([ABC])(?![a-zA-Z])/g,(m,k)=>names[ids['ABC'.indexOf(k)]]||m)
}
const beats=[
['첫 주문을 받는다','빈 잔을 건넨다','우유 양을 확인한다','둘의 표정을 살핀다','스팀 소리에 귀를 쫑긋한다','거품을 들여다본다','잔을 받쳐 준다','결과를 기다린다','고개를 갸웃한다','수염을 만진다','스틱을 건넨다','눈을 가린다','잔을 받아 든다','닮은 얼굴을 찾는다','한 입 맛보려 한다','거품 수염을 보고 웃는다'],
['하늘을 살핀다','우비를 여민다','우산을 기울인다','손잡이를 같이 잡는다','뒤를 따른다','보폭을 맞춘다','웅덩이를 가리킨다','수면을 본다','비친 얼굴에 인사한다','눈을 깜빡인다','물결을 따라간다','한 발 물러난다','물보라를 피한다','눈을 감는다','우비를 턴다','젖은 친구에게 수건을 내민다'],
['앞치마를 맨다','재료를 건넨다','그릇을 잡는다','재채기에 놀란다','반죽을 나눈다','함께 꾹꾹이를 한다','밀대를 받는다','두께를 확인한다','발바닥을 내민다','모양을 비교한다','오븐 장갑을 낀다','향을 맡는다','쿠키를 골라 든다','눈을 반짝인다','부스러기를 발견한다','입가의 증거를 가리킨다'],
['옆에서 귀를 세운다','시선을 따라간다','눈짓으로 신호를 준다','고개를 끄덕인다','발끝을 모은다','숨을 죽인다','놀라서 멈춘다','주변을 살핀다','앞발로 가리킨다','고개를 갸웃한다','가까이 다가온다','결과를 기다린다','눈을 크게 뜬다','친구를 돌아본다','웃음을 참는다','카메라와 눈을 맞춘다']
]
function ensemble(w,ids){
w.cast=[...ids]
if(ids.length===1&&!w.story)return w
w.title=groupName(ids)+'  |  '+w.topic
const castInfo=ids.map((c,j)=>'ABC'[j]+' '+names[c]+' ('+looks[c]+')').join(', ')
w.cuts.forEach((x,i)=>{
let original=x.scene,scene=roleText(original,ids)
x.cap=roleText(x.cap,ids)
if(ids.length>1&&!w.story){scene=scene.replaceAll('혼자','친구들과 함께').replaceAll('둘이',ids.length===3?'셋이':'둘이');x.cap=x.cap.replaceAll('나 혼잔데?',ids.length===3?'우리 셋인데?':'우리 둘인데?')}
if(!w.story&&!ids.some(c=>scene.includes(names[c])))scene=names[ids[0]]+' — '+scene
let missing=ids.filter(c=>!scene.includes(names[c]))
if(w.story&&!ids.some(c=>scene.includes(names[c])))missing=missing.slice(1)
if(ids.length>1&&missing.length){
 const helper=missing[i%missing.length]
 scene+=' / '+names[helper]+' — '+beats[Math.min(3,w.e)][i]
}
x.scene=scene
let context=w.source?.place||settings[w.e]||w.brief.replace(w.story||'','')
x.prompt=[castInfo,roleText(context,ids),scene,ids.length+'마리 모두 한 공간에 함께 등장. 선택 순서대로 왼쪽부터 배치. 얼굴·눈색·체형·털 무늬와 의상은 컷마다 동일하게 유지. 세로 9:16 DSLR 자연광 실사, 분할 화면·글자·로고 제외'].join('. ')
})
return w
}
async function composePhotos(w){
if(w.topic==='범인은 리모컨'&&w.cast.join()==='0,1'){w.cuts.forEach((x,i)=>{x.src='classics/'+i+'.webp';x.zoom=1});w.imported=true;return w}
if(w.cast.length===1)return w
const can=document.createElement('canvas');can.width=432;can.height=768
const ctx=can.getContext('2d'),height=can.height/w.cast.length
for(let [i,x] of w.cuts.entries()){
 let photos=await Promise.all(w.cast.map(async c=>{
 let im=new Image()
 let src=x.src.replace(/(im|more)\d-/,(_,kind)=>kind+c+"-")
 let index=Number(src.match(/-(\d+)\.webp/)[1])
 if(src.includes('/im')&&[8,13].includes(index))src=src.replace(/-\d+\.webp/,'-'+(index-1)+'.webp')
 im.src=photo(src);await im.decode();return im
 }))
 photos.forEach((im,j)=>{
 const sw=im.naturalWidth,sh=sw*height/can.width
 const y=im.naturalHeight*(i===0&&im.src.includes('/im')?.68:.39)
 ctx.drawImage(im,0,Math.max(0,Math.min(im.naturalHeight-sh,y-sh/2)),sw,sh,0,j*height,can.width,height)
 if(j){ctx.fillStyle='#19151e';ctx.fillRect(0,j*height-2,432,4)}
 })
 x.src=can.toDataURL('image/jpeg',.91);x.zoom=1
}
return w
}
async function createWork(w,ids){
modal.close();$('make').disabled=true
try{
let prepared=ensemble(w.e===3&&!w.source?direct(w):w,[...ids])
if(ids.includes(1))for(let x of prepared.cuts)if(!x.prompt.includes('IMG_4318.jpeg'))x.prompt=looks[1]+'. '+x.prompt
let result=await composePhotos(prepared)
p=result;castIds=[...result.cast];cat=castIds[0];remember(w.topic);showResult();toast('15초 제작안과 16컷 시안을 만들었어')
}catch(e){console.error(e);toast('사진을 불러오지 못했어. 다시 시도해 줘.')}
finally{$('make').disabled=false}
}
