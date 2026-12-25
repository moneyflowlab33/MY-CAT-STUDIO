const $=id=>document.getElementById(id),paths={
folder:'M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z',
save:'M4 3H16L21 8V21H3V3Z M8 3V9H15V3 M7 21V14H17V21',
settings:'M3 6H8M12 6H21M3 17H13M17 17H21M8 4H12V8H8ZM13 15H17V19H13Z',
magic:'M10 9L15 14L6 23L1 18Z M16 1L17.5 5.5L22 7L17.5 8.5L16 13L14.5 8.5L10 7L14.5 5.5Z M5 2V7M2.5 4.5H7.5M20 15V21M17 18H23',
history:'M3 5V10H8M3 10A9 9 0 1 1 4 17M12 7V12L16 14',
grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
list:'M3 5H5M3 12H5M3 19H5M9 5H21M9 12H21M9 19H21',
play:'M6 4L20 12L6 20Z',pen:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',
clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L15 14',
phone:'M6 2H18V22H6ZM11 19H13',sound:'M2 10V14M6 6V18M10 3V21M14 8V16M18 5V19M22 10V14',
film:'M2 5H22V19H2ZM6 5V19M18 5V19M2 10H6M18 10H22M2 14H6M18 14H22'}
const icon=(k,w=18)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="currentColor" fill="'+(k==='play'?'currentColor':'none')+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let cat=0,ep=0,p=build(0,0),detail=false,timer,tid,records=JSON.parse(localStorage.mcsHistory||'["테니스","골프","택배 언박싱","명품백과 상자","포토부스","TV 리모컨 쟁탈전"]')
const db=new Promise((resolve,reject)=>{let r=indexedDB.open('myCatWorks',1);r.onupgradeneeded=()=>r.result.createObjectStore('works',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=reject})
async function query(method,arg){let d=await db;return new Promise((ok,no)=>{let tr=d.transaction('works','readwrite'),s=tr.objectStore('works'),r=arg?s[method](arg):s[method]();tr.oncomplete=()=>ok(r.result);tr.onabort=no})}
function toast(t){clearTimeout(tid);let b=$('toast');($('modal').open?$('modal'):document.body).append(b);b.textContent=t;tid=setTimeout(()=>b.textContent='',3100)}
function remember(t){if(!records.includes(t))records.unshift(t);try{localStorage.mcsHistory=JSON.stringify(records)}catch{toast('소재 기록 저장 공간을 확인해 줘')}}
const norm=s=>s.toLowerCase().replace(/[^가-힣a-z0-9]/g,'')
function similar(t){let a=norm(t);return records.find(x=>{let b=norm(x);return a===b||a&&b&&(a.includes(b)||b.includes(a)||[...a].filter((_,i)=>i&&b.includes(a.slice(i-1,i+1))).length>=Math.min(a.length,b.length)*.55)})}
function setup(){
castButtons()
$('choices').innerHTML=titles.map((n,i)=>'<button class="'+(ep===i?'sel':'')+'" onclick="ep='+i+';setup()"><div class="thumb" style="background-image:url('+photo(picture(cat,i,[12,2,12][i]))+')"></div><div><b>'+n+'</b><small>'+(['카페 · 코미디','일상 · 반전','베이킹 · 먹방'][i])+(records.includes(n)?' · 사용함':'')+'</small></div><i></i></button>').join('')
$('preset').className=ep>=3?'':'sel';$('free').className=ep===3?'sel':'';$('custom').hidden=ep!==3;$('choices').hidden=ep>=3;dailyUI()
}
function basicSuggestion(){$('suggest').value=$('topic').value.trim()?recommend(cat,$('topic').value.trim()):''}
$('preset').onclick=()=>{ep=Math.max(0,titles.findIndex(t=>!records.includes(t)));setup()};$('free').onclick=()=>{ep=3;setup();$('topic').focus()}
const timing=i=>times[i].toFixed(1)+' – '+times[i+1].toFixed(1)+'초',num=i=>String(i+1).padStart(2,'0')
function style(x){return 'transform:scale('+x.zoom+');filter:brightness('+x.light+') sepia('+Math.abs(x.tone)*.45+') hue-rotate('+(x.tone<0?172:0)+'deg)'}
function frame(x,i,extra){return '<div class="frame"><img alt="'+esc(x.scene)+'" src="'+photo(x.src)+'" style="'+style(x)+'">'+extra+'</div>'}
const full=x=>x.prompt+rangeText(x)+(x.comment?'\n이 컷만 수정, 나머지 유지. '+x.comment:'')
function render(){
$('profile').style.backgroundImage='url('+photo('a'+p.c+'.webp')+')';$('title').textContent=p.title
$('meta').innerHTML=icon('clock',16)+'15초 <span>·</span>'+icon('film',16)+'16컷 <span>·</span>'+icon('phone',16)+'9:16 <span>·</span> 실사풍'
$('notice').textContent=p.imported?'사진 16컷':p.e>=3?'스토리 시안 · 준비된 사진을 사용해요. 상세 보기에서 프롬프트를 복사하거나 16컷을 교체할 수 있어요.':p.e?'사진 8장과 확대 구도로 구성한 16컷':'';if(p.cast?.length>1&&!p.imported)$('notice').textContent=groupName(p.cast)+' · 위에서부터 선택 순서대로 배치한 분할 시안이에요. 프롬프트는 한 장면에 함께 등장하도록 구성했어요.'
if((p.cast||[p.c]).includes(1)&&!p.imported)$('notice').textContent+=($('notice').textContent?' · ':'')+'설희는 새 기준을 프롬프트에 적용하며, 시안에는 기존 사진을 사용해요.'
$('grid').className=detail?'':'sel';$('list').className=detail?'sel':'';$('cards').className=detail?'detail':''
$('cards').innerHTML=(detail?'<div class="row" style="flex-wrap:wrap"><button class="outline" onclick="copyPlan()">16컷 프롬프트 복사</button><button class="outline" onclick="sheet()">16컷 불러오기</button></div>':'')+p.cuts.map((x,i)=>'<div class="card" role="button" tabindex="0" onkeydown="if(event.key===\'Enter\')edit('+i+')" onclick="edit('+i+')">'+frame(x,i,'<span class="num">'+num(i)+'</span><span class="pen">'+icon('pen',15)+'</span><div class="time">'+timing(i)+'</div>')+'<div class="cap"><b>'+esc(x.cap||'자막 없음')+'</b><small>'+icon('sound',15)+esc(x.sfx)+'</small>'+(detail?'<p>'+esc(x.scene)+'</p><small>이미지 프롬프트</small><p class="prompt">'+esc(full(x))+'</p>':'')+'</div></div>').join('')
}
$('grid').onclick=()=>{detail=false;render()};$('list').onclick=()=>{detail=true;render()}
const modal=$('modal')
function openBox(title,html){clearInterval(timer);document.body.append($('toast'));$('toast').textContent='';modal.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button class="close" aria-label="닫기" onclick="modal.close()">✕</button></div>'+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.onclose=()=>clearInterval(timer)
function showResult(){setup();render();if(innerWidth<921)document.querySelector('article').scrollIntoView({behavior:'smooth'})}
$('make').onclick=()=>{
let t=ep===4?selected.title:ep===3?$('topic').value.trim()||$('script').value.trim().slice(0,24):titles[ep];if(!t)return toast('자유주제를 입력해 줘')
let match=similar(t)||past().find(v=>norm(v.title)===norm(t))?.title
function create(){return createWork(compose(t),castIds)}
if(match){openBox('사용한 소재와 비슷해','<p>기록에 ‘'+esc(match)+'’이 있어. 다른 소재를 선택하거나 변형해서 제작할 수 있어.</p><div class="row"><button id="alt" class="purple">다른 소재 선택</button><button id="repeat" class="outline">그래도 만들기</button></div>');$('repeat').onclick=create;$('alt').onclick=()=>{modal.close();let unused=titles.findIndex(x=>!similar(x));if(unused<0){$('free').click();$('topic').value='';suggestion()}else{ep=unused;setup()}}}else create()
}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('복사했어')}catch{openBox('직접 복사','<textarea style="height:50vh">'+esc(t)+'</textarea>');modal.querySelector('textarea').select()}}
function copyPlan(){copy('세로 9:16 사진 16장을 4열 4행으로 배치. 여백, 경계선, 글자 없음. 동일한 주인공과 배경 유지.\n'+p.cuts.map((x,i)=>num(i)+' '+full(x)).join('\n'))}
async function readPhoto(f,n){let bmp=await createImageBitmap(f),w=bmp.width/n,h=bmp.height/n,sw=Math.min(w,h*9/16),sh=sw*16/9,canvas=document.createElement('canvas');canvas.width=Math.min(720,Math.ceil(sw));canvas.height=canvas.width*16/9;let out=[];for(let i=0;i<n*n;i++){canvas.getContext('2d').drawImage(bmp,i%n*w+(w-sw)/2,Math.floor(i/n)*h+(h-sh)/2,sw,sh,0,0,canvas.width,canvas.height);out.push(canvas.toDataURL('image/jpeg',.9))}bmp.close();return out}
function sheet(){openBox('16컷 교체','<p>4열 × 4행으로 이어 붙인 사진 한 장을 선택해 줘. 왼쪽 위부터 순서대로 나눠 현재 사진 16장을 교체해. 제작안은 유지돼.</p><input type="file" id="file" accept="image/*"><button class="purple" id="replace">사진 교체</button>');$('replace').onclick=async()=>{try{let pics=await readPhoto($('file').files[0],4);p.cuts.forEach((x,i)=>Object.assign(x,{src:pics[i],light:1,zoom:1,tone:0}));p.imported=true;render();modal.close()}catch{toast('4×4 이미지 파일을 확인해 줘')}}}
function edit(i){
let x=structuredClone(p.cuts[i])
openBox('컷 '+num(i)+'　'+timing(i),'<div class="editor"><div><div id="shot"></div><small>사진 위를 드래그하면 프롬프트에 수정 범위가 지정돼요. 색감과 확대는 컷 전체에 적용돼요.</small><button id="clearBox">범위 지우기</button><label>사진 한 장 교체<input type="file" id="one" accept="image/*"></label><button class="outline" id="download">이미지 저장</button></div><div>'+['scene','cap','sfx','prompt','comment'].map((k,j)=>'<label>'+['장면 설명','자막','효과음','이미지 생성 프롬프트','부분 수정 코멘트'][j]+(j===1||j===2?'<input id="'+k+'" value="'+esc(x[k])+'">':'<textarea id="'+k+'" placeholder="예) 조금 더 밝게, 얼굴 확대">'+esc(x[k])+'</textarea>')+'</label>').join('')+'<small>밝게·어둡게·확대·축소·따뜻하게·차갑게는 사진에 적용돼요. 그 외 지시는 프롬프트에 반영돼요.</small><div class="row"><button class="outline" id="reset">보정 초기화</button><button class="outline" id="copy">프롬프트 복사</button><button class="purple" id="apply">이 컷만 적용</button></div></div></div>')
function paint(){$('shot').innerHTML=frame(x,i,'');area(x)}
let base={zoom:x.zoom,light:x.light,tone:x.tone}
function update(){for(let k of ['scene','cap','sfx','prompt','comment'])x[k]=$(k).value}
$('comment').oninput=()=>{let s=$('comment').value;Object.assign(x,base);if(/밝|화사/.test(s))x.light=1.22;if(/어둡|어둑|어둬/.test(s))x.light=.77;if(/확대|클로즈업|크게/.test(s))x.zoom=1.5;if(/축소|작게/.test(s))x.zoom=1;if(/따뜻|웜/.test(s))x.tone=1;if(/차갑|시원/.test(s))x.tone=-1;paint()}
$('reset').onclick=()=>{base={light:1,zoom:1,tone:0};Object.assign(x,base);$('comment').value='';paint()}
$('one').onchange=async e=>{try{delete x.box;x.src=(await readPhoto(e.target.files[0],1))[0];base={light:1,zoom:1,tone:0};Object.assign(x,base);paint()}catch{toast('이미지를 읽을 수 없어')}}
$('download').onclick=()=>{let a=document.createElement('a'),can=document.createElement('canvas'),img=$('shot').querySelector('img');can.width=720;can.height=1280;let ctx=can.getContext('2d');ctx.filter=img.style.filter;ctx.drawImage(img,360*(1-x.zoom),640*(1-x.zoom),720*x.zoom,1280*x.zoom);a.href=can.toDataURL();a.download=names[p.c]+'-'+num(i)+'.png';a.click()}
$('copy').onclick=()=>{update();copy(full(x))};$('apply').onclick=()=>{update();p.cuts[i]=x;modal.close();render();toast('컷 '+num(i)+' 수정 완료 · 저장을 누르면 보관함에 반영돼')};paint()
}
$('play').onclick=()=>{openBox('15초 미리보기','<div class="movie"><div id="screen"></div><progress max="15" id="progress"></progress><div class="row"><button id="pause" class="outline">일시정지</button><small id="counter"></small></div><small>무음 시안 · 효과음은 제작용 표기</small></div>');let start=performance.now(),elapsed=0,last=-1,paused=false
function tick(){if(paused)return;elapsed=Math.min(15,(performance.now()-start)/1000);let i=times.findIndex(t=>t>elapsed)-1;if(i<0)i=15;if(i!==last){let x=p.cuts[i];$('screen').innerHTML=frame(x,i,'<span class="num">'+num(i)+'</span><span class="sub">'+esc(x.cap)+'</span>');last=i}$('progress').value=elapsed;$('counter').textContent=elapsed.toFixed(1)+' / 15.0초';if(elapsed===15){paused=true;$('pause').textContent='다시 재생'}}
$('pause').onclick=()=>{if(elapsed===15)elapsed=0;paused=!paused;start=performance.now()-elapsed*1000;$('pause').textContent=paused?'계속 재생':'일시정지'};tick();timer=setInterval(tick,35)}
async function saveWork(work){try{await query('put',{...work,date:Date.now()});remember(work.topic);setup();toast('이 브라우저의 보관함에 저장했어');return true}catch{toast('저장 공간 또는 브라우저 권한을 확인해 줘')}}
$('save').onclick=()=>saveWork(p)
$('library').onclick=async()=>{let works=await query('getAll'),previous=past();openBox('보관함',previous.map((v,i)=>'<div class="record"><small>기존 캣스튜디오</small><b>'+esc(v.title)+'</b><button class="outline" onclick="restoreOld(past()['+i+'])">기존 작품 열기</button></div>').join('')+'<p>현재 기기와 브라우저에 저장돼요. 사이트 데이터를 지우면 작품도 삭제돼요.</p><br>'+(works.length?works.sort((a,b)=>b.date-a.date).map((w,i)=>'<div class="record"><b>'+esc(w.title)+'</b><small>'+new Date(w.date).toLocaleString('ko-KR')+'</small><div class="row"><button class="purple" id="load'+i+'">불러오기</button><button class="outline" id="dup'+i+'">복제</button></div></div>').join(''):'저장한 작품이 없어. 스튜디오에서 저장을 눌러 줘.'))
works.forEach((w,i)=>{$('load'+i).onclick=()=>{loadWork(w)};$('dup'+i).onclick=async()=>{if(await saveWork({...w,id:crypto.randomUUID(),title:w.title+' 복사본'}))$('library').click()}})}
$('historyBtn').onclick=()=>{openBox('소재 기록','<p>이전 작업에서 확인한 소재와 이 브라우저에서 만든 주제의 문구를 비교해요.</p><input id="old" placeholder="이전에 사용한 소재 추가"><button id="add" class="purple">기록 추가</button><br>'+records.map(t=>'<div class="record">'+esc(t)+'</div>').join(''));$('add').onclick=()=>{if($('old').value.trim())remember($('old').value.trim());$('historyBtn').click()}}
$('home').onclick=()=>scrollTo({top:0,behavior:'smooth'})

