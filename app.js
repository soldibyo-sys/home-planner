'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const D='월화수목금';
const M='전자레인지',I='인덕션';
/* 계획 내용은 로그인한 뒤 저장소에서 받는다. 이 파일에는 가족 정보를 적지 않는다. */
let P0={},T=[],KID={},MORN=[],MATH=[],MEET=[],MEAL=[],REC=[],SHOP=[],EAT=[],OFF={};
const nm=t=>t.replace(/ (\d|반 |한 줌|조금|4분).*$/,'');
/* 레시피 재료를 장보기 품목과 잇는다 */
const buy=(k,i)=>{const names=SHOP[k].flatMap(g=>g[1]).map(nm).sort((a,b)=>b.length-a.length),home=SHOP[k].at(-1)[1];
 return REC[k][i][0].map(t=>{const n=t.startsWith('밥')?'쌀':names.find(x=>t.startsWith(x));if(!n)console.error('장보기에 없는 재료',k,i,t);return{n,t,home:home.includes(n)}})};
const spice=k=>[...new Set(REC[k].flatMap(r=>r[1]).map(nm))].filter(x=>x!='물');
/* ───────── 날짜 ───────── */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let DAYS=[];
const setPlan=p=>{P0=p;({T,KID,MORN,MATH,MEET,MEAL,REC,SHOP,EAT,OFF}=p);DAYS=[];const[y,m,q]=p.start.split('-').map(Number);
 for(let w=0;w<8;w++)for(let i=0;i<5;i++){const d=new Date(y,m-1,q+w*7+i);DAYS.push({w,i,d,id:iso(d),md:d.getMonth()+1+'/'+d.getDate(),off:OFF[iso(d)]})}
 for(const k in KID){TOP[k][0]=KID[k].n+' 계획'}document.title=p.title;at=cur()};
const today=()=>iso(new Date());
const cur=()=>{const t=today(),k=DAYS.findIndex(x=>x.id>=t);return k<0?DAYS.length-1:k};
const range=w=>DAYS[w*5].md+'~'+DAYS[w*5+4].md;
const label=x=>`${x.d.getMonth()+1}월 ${x.d.getDate()}일 ${D[x.i]}요일`;
const rel=x=>{const t=new Date();t.setHours(0,0,0,0);const n=Math.round((x.d-t)/864e5);return n==0?'오늘':n==1?'내일':n>1?n+'일 뒤':-n+'일 전'};
let at=0,mw=null,sm='dish',tab={kid1:0,kid2:0};
const week=()=>mw??(mw=DAYS[cur()].w);
/* ───────── 저장: 체크와 메모 ─────────
   S는 화면에 보이는 값, wait는 아직 저장소에 못 보낸 것(인터넷이 끊겨도 남는다). */
const LS='family-plan';let S={checks:{},notes:{}},wait={},sending=false,online=true;
const sb=supabase.createClient(CONFIG.url,CONFIG.key);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(LS+k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(LS+k,JSON.stringify(v))}catch{}};
const keep=()=>{store('-state',S);store('-wait',wait)};
const where=()=>{const n=Object.keys(wait).length;$$('.where').forEach(e=>e.textContent=online&&!n?'체크와 메모를 가족이 함께 봐요.':'인터넷에 연결되면 가족에게 보여요.')};
let mt;const say=t=>{$('#msg').textContent=t;clearTimeout(mt);mt=setTimeout(()=>$('#msg').textContent='',5000)};
const val=(c,k)=>S[c][k];
function put(c,k,v){S[c][k]=v;wait[c+'/'+k]={kind:c,key:k,value:v};keep();where();send()}
/* 한 번에 한 묶음씩 보낸다. 보내는 사이 또 바뀐 것은 다음 묶음에 나간다. */
async function send(){
 if(sending)return;sending=true;
 try{while(Object.keys(wait).length){
  const batch={...wait};
  const{error}=await sb.from('family_state').upsert(Object.values(batch),{onConflict:'kind,key'});
  if(error){online=false;break}
  online=true;
  for(const id in batch)if(wait[id]===batch[id])Reflect.deleteProperty(wait,id);
  keep();
 }}catch{online=false}finally{sending=false;where()}
}
const take=row=>{const id=row.kind+'/'+row.key;if(wait[id]||(row.kind=='notes'&&nt[row.key])||!S[row.kind])return;S[row.kind][row.key]=row.kind=='checks'?row.value===true:String(row.value??'')};
/* 다른 기기에서 바뀐 것을 모두 다시 읽는다 */
async function pull(){
 const rows=[];
 for(let from=0;;from+=1000){
  const{data,error}=await sb.from('family_state').select('kind,key,value').order('kind').order('key').range(from,from+999);
  if(error){online=false;where();return false}
  rows.push(...data);if(data.length<1000)break;
 }
 online=true;rows.forEach(take);keep();sync();return true;
}
function sync(){$$('input[data-k]').forEach(e=>e.checked=!!val('checks',e.dataset.k));$$('textarea[data-n]').forEach(e=>{if(e!==document.activeElement)e.value=val('notes',e.dataset.n)||''});count();arcade.gates();stickers.stick();extra.paint();where()}
function count(){$$('[data-c]').forEach(e=>{const a=$$('input[data-k]',e.closest('.card')||document);e.textContent=a.filter(x=>x.checked).length+'/'+a.length})}
/* ───────── 조각 ───────── */
const ck=(k,t,s='',u='')=>`<label class="ck"><input type="checkbox" id="${k}${u}" data-k="${k}"><span><span class="t">${t}</span>${s?`<small>${s}</small>`:''}</span></label>`;
const heat=m=>`<span class="how ${m.how==I?'fire':''}">${m.how}</span><ul class="heat">${m.heat.map(h=>`<li>${h}</li>`).join('')}</ul>`;
const li=a=>a.map(t=>`<li>${t}</li>`).join('');
const dish=x=>{const m=MEAL[x.w%4][x.i],r=REC[x.w%4][x.i];return `<details class="dish"><summary><span class="lunch">${m.l}</span><span class="see">재료·레시피</span></summary><div class="rec"><h4>재료 (2인분)</h4><ul class="ing">${li(r[0])}</ul><h4>양념</h4><ul class="ing">${li(r[1])}</ul><h4>전날 저녁</h4><ol>${li(r[2])}</ol><h4>출근 전</h4><ol>${li(r[3])}</ol><h4>먹을 때, ${m.how}</h4><ul>${li(m.heat)}</ul></div></details>`};
const main=m=>m.l.split(',')[0];
const seg=(a,on,act)=>`<div class="seg">${a.map(([v,t])=>`<button type="button" data-a="${act}" data-v="${v}" aria-pressed="${v==on}">${t}</button>`).join('')}</div>`;
const weekSeg=on=>seg([0,1,2,3,4,5,6,7].map(w=>[w,range(w)]),on,'week');
const g=(...p)=>`<svg viewBox="0 0 48 48" aria-hidden="true">${p.join('')}</svg>`;
const P=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const ST='fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"';
const book=(a,b)=>g(P('M4 11q11-5 20 2v28q-9-7-20-3z',a),P('M44 11q-11-5-20 2v28q9-7 20-3z',b),`<path d="M10 18q5-1 9 1M10 25q5-1 9 1M29 19q5-2 9-1M29 26q5-2 9-1" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);
const IC={
morning:g(C(24,26,19,'#f7932b'),C(24,26,14,'#fff'),P('M8 12l7-6M40 12l-7-6','none','stroke="#c02a14" stroke-width="5" stroke-linecap="round"'),`<path d="M24 17v9l7 4" stroke="#2b1510" ${ST}/>`),
kid1:book('#1b4fb5','#5c8cf0'),kid2:book('#83298f','#c86ad4'),
math:g(P('M4 34h10v10H4z','#ffc06a'),P('M14 26h10v18H14z','#f7932b'),P('M24 17h10v27H24z','#e06a10'),P('M34 8h10v36H34z','#c02a14')),
meeting:g(P('M4 6h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H16l-8 8v-8H4z','#f7932b'),P('M20 20h20a4 4 0 0 1 4 4v18l-7-6H20a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z','#2f7d4a')),
meals:g(P('M4 22h40a20 20 0 0 1-40 0z','#c02a14'),P('M8 22q4-12 16-12t16 12z','#fff'),C(18,17,3,'#f7932b'),C(28,15,3,'#2f7d4a'),P('M16 40h16v4H16z','#8f1d0c')),
lunch:g('<rect x="3" y="10" width="42" height="30" rx="5" fill="#2b1510" stroke="#a88" />','<rect x="8" y="15" width="24" height="20" rx="3" fill="#ffc06a"/>',C(38,19,2.5,'#f7932b'),C(38,27,2.5,'#fff'),P('M12 27h16a8 6 0 0 1-16 0z','#c02a14')),
prep:g(P('M3 26h34v5a10 10 0 0 1-10 10H13A10 10 0 0 1 3 31z','#6b4f45'),P('M35 27h11v5H35z','#c02a14'),`<path d="M12 20q-4-5 0-9M20 20q-4-5 0-9M28 20q-4-5 0-9" stroke="#f7932b" ${ST}/>`),
shop:g(P('M7 18h34l-4 25H11z','#f7932b'),`<path d="M16 18q0-12 8-12t8 12" stroke="#c02a14" ${ST}/>`,C(18,29,3,'#fff'),C(30,29,3,'#fff'))};
const TOP={
today:['오늘 할 일',''],
morning:['오전 시간표','9시부터 12시까지'],kid1:['계획','요일별 할 일, 과목별 전략'],kid2:['계획','요일별 할 일, 과목별 전략'],math:['8주 수학 진행표','이번 주 단원 확인'],meeting:['아이들과 정할 것','가족 회의 메모'],
meals:['아침·점심 식단','주별 메뉴와 데우는 시간'],lunch:['점심 먹는 순서','아이들이 보는 안내'],prep:['점심 준비','전날 저녁, 출근 전'],shop:['점심 장보기','메뉴별로 살 것 체크']};
const EDU=['kid1','kid2','morning','math','meeting','stickers','books','words','weekly','cheer'],FOOD=['meals','lunch','prep','shop'];
const tile=k=>`<a class="tile ${KID[k]?.c||''}" href="#${k}">${IC[k]}<span><b>${TOP[k][0]}</b><small>${TOP[k][1]}</small></span></a>`;
/* ───────── 그림 ───────── */
const tang=(x,y,r)=>`<ellipse cx="${x+3}" cy="${y+r*.9}" rx="${r}" ry="${r*.28}" fill="#7a3a10" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ff7a1a"/><path d="M${x-r*.7} ${y-r*.2}a${r*.8} ${r*.8} 0 0 1 ${r*.7}-${r*.55}" stroke="#ffc27a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x} ${y-r}q${r*.6}-${r*.6} ${r}-${r*.1}q-${r*.6} ${r*.4}-${r} ${r*.1}z" fill="#2f7d4a"/>`;
const flakes=[[330,40],[362,78],[398,30],[440,66],[476,34],[500,92],[350,118],[462,112],[420,100]].map(([x,y],i)=>`<circle class="flake" style="animation-duration:${9+i*4%5}s;animation-delay:-${i*2.3}s" cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('');
const ART=`<svg viewBox="0 0 800 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="눈 오는 창가 책상 위의 책과 귤, 김이 나는 그릇">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#23386f"/><stop offset="1" stop-color="#6b7fc0"/></linearGradient><clipPath id="win"><rect x="306" y="12" width="216" height="168"/></clipPath></defs>
<rect x="294" y="0" width="240" height="192" rx="6" fill="#fff3e0"/><g clip-path="url(#win)"><rect x="306" y="12" width="216" height="168" fill="url(#sky)"/><path d="M300 150q60-40 120-12t110-10v60H300z" fill="#dfe6fb"/><path d="M300 168q70-24 130-6t100-8v40H300z" fill="#fff"/><g class="snowman"><circle cx="462" cy="146" r="20" fill="#fff"/><circle cx="462" cy="118" r="13" fill="#fff"/><path d="M449 127h26v6h-26z" fill="#c02a14"/><circle cx="458" cy="116" r="1.8" fill="#222"/><circle cx="467" cy="116" r="1.8" fill="#222"/><path d="M463 120l12 2-12 2z" fill="#ff7a1a"/></g>${flakes}</g><path d="M410 12h8v168h-8z" fill="#fff3e0"/>
<g class="peek"></g><path d="M0 200h800v50H0z" fill="#a4521a"/><path d="M0 200h800v9H0z" fill="#c96f2b"/>
<path d="M196 196h118v18H196z" fill="#1b4fb5"/><path d="M304 199h10v12h-10z" fill="#fff"/><path d="M206 176h104v20H206z" fill="#83298f"/><path d="M206 179h9v14h-9z" fill="#fff"/><path d="M200 158h98v18h-98z" fill="#c02a14"/><path d="M288 161h10v12h-10z" fill="#fff"/><path d="M196 208h122v8H196z" fill="#5e2b0b" opacity=".5"/>
<path d="M236 158l52-14 3 8-40 6z" fill="#ffd24d"/><path d="M288 144l12 1-9 7z" fill="#2b1510"/>
${tang(372,176,24)}${tang(420,172,27)}${tang(396,148,25)}<path d="M340 178h108l-14 42h-80z" fill="#7a3f17"/><path d="M340 178h108l-3 10H343z" fill="#99541f"/><path d="M352 198h86M356 209h78" stroke="#5e2b0b" stroke-width="3"/>
${tang(492,206,21)}
<path d="M548 178h104q0 42-34 42h-36q-34 0-34-42z" fill="#fff3e0"/><path d="M618 220q34 0 34-42h-22q0 34-26 42z" fill="#e8cfae"/><ellipse cx="600" cy="178" rx="52" ry="11" fill="#c02a14"/><ellipse cx="590" cy="177" rx="13" ry="4" fill="#ffd24d"/><ellipse cx="617" cy="179" rx="10" ry="3.500" fill="#2f7d4a"/>
<path class="steam" d="M578 156q-12-16 0-30t0-28M604 152q-12-16 0-30t0-28M630 156q-12-16 0-30t0-28" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
</svg>`;
/* ───────── 화면 ───────── */
const V={
today(){const x=DAYS[at],m=MEAL[x.w%4][x.i],n=DAYS[at+1];let ev='';
 if(n){const y=new Date(n.d);y.setDate(y.getDate()-1);ev=`<div><dt>${y.getMonth()+1}/${y.getDate()}(${'일월화수목금토'[y.getDay()]}) 저녁</dt><dd>${MEAL[n.w%4][n.i].eve}<span class="sub">${n.md} ${MEAL[n.w%4][n.i].l} 준비</span></dd></div>`}
 return `<div data-cheer="${x.id<=today()?x.id:today()}"></div><div class="step"><button type="button" data-a="day" data-v="-1" ${at?'':'disabled'}>이전</button><div><h2>${label(x)}</h2><span class="sub">${rel(x)} · ${x.w+1}주차${x.off?' · '+x.off:''}</span></div><button type="button" data-a="day" data-v="1" ${n?'':'disabled'}>다음</button></div>
 ${x.off?`<p class="note" style="margin:0 0 16px">${x.off}이라 공부 계획은 쉬어요.</p>`:`<div class="two">${Object.entries(KID).map(([k,c])=>`<section class="card ${c.c}"><h3><span class="${c.c}c">${c.n}</span><span class="cnt" data-c></span></h3>${T.map((_,j)=>`<div class="tk">${ck(`${x.id}-${k}-${j}`,c.day[x.i][j],(c.T||T)[j]+' · '+c.lab[j])}${extra.go(x.id,k,j)}</div>`).join('')}<dl class="rows"><div><dt>${c.aft}</dt><dd>${c.day[x.i][4]}</dd></div></dl><div class="acts"><a class="line" href="#books" data-kidgo="${k}">독서 기록장</a><a class="line" href="#words" data-kidgo="${k}">단어 카드</a></div><div class="won" data-won="${k}_${x.id}" aria-live="polite"></div></section>`).join('')}</div>${extra.hear()}`}
 <div class="two" style="margin-top:16px"><section class="card"><h3>밥</h3><dl class="rows"><div><dt>아침</dt><dd>${m.b}</dd></div><div><dt>점심</dt><dd>${dish(x)}${heat(m)}</dd></div></dl></section>
 <section class="card"><h3>부모님 준비</h3><dl class="rows"><div><dt>출근 전</dt><dd>${m.am}</dd></div>${ev}</dl></section></div>`},
morning(){return `<table><thead><tr><th style="width:62px">시간</th><th class="fc">${KID.kid1.n}</th><th class="sc">${KID.kid2.n}</th></tr></thead><tbody>${MORN.map(r=>`<tr class="${r[2]?'':'br'}"><th>${r[0]}</th>${r[2]?`<td>${r[1]}</td><td>${r[2]}</td>`:`<td colspan="2">${r[1]}</td>`}</tr>`).join('')}</tbody></table><p class="note">${P0.morningNote}</p>`},
math(){const w=DAYS[cur()].w,f=t=>t[0]=='*'?`<span class="tag">6학년 선행</span><br>${t.slice(1)}`:t;
 return `<table><thead><tr><th style="width:82px">주</th><th class="fc">${KID.kid1.n}</th><th class="sc">${KID.kid2.n}</th></tr></thead><tbody>${MATH.map((r,i)=>`<tr class="${i==w?'here':''}"><td><b>${i+1}주</b><span class="sub">${r[0]}</span>${i==w?`<span class="tag">${DAYS[w*5].id>today()?'다음 차례':'이번 주'}</span>`:''}</td><td>${f(r[1])}</td><td>${f(r[2])}</td></tr>`).join('')}</tbody></table><p class="note">${P0.mathNote}</p>`},
meeting(){return `<p style="margin-bottom:16px">이야기한 뒤 체크하고, 정한 내용을 적어 두세요.</p><div class="two">${MEET.map(([k,t,s])=>`<section class="card">${ck('meet-'+k,`<b>${t}</b>`,s).replace('class="ck"','class="ck" style="border:0;padding:0"')}<textarea id="note-${k}" data-n="${k}" rows="2" aria-label="${t}: 정한 내용" placeholder="정한 내용"></textarea></section>`).join('')}</div><p class="note">${P0.meetNote}</p>`},
meals(){const w=week(),all=w=='all',t=DAYS[cur()].id;return seg([...[0,1,2,3,4,5,6,7].map(i=>[i,range(i)]),['all','전체 보기']],w,'week')+
 `<p style="margin-bottom:10px">점심 메뉴를 누르면 재료와 레시피가 열려요.</p>`+(all?[0,1,2,3,4,5,6,7]:[w]).map(k=>`<section>${all?`<h2 style="margin-top:22px">${range(k)}</h2>`:''}${DAYS.slice(k*5,k*5+5).map(x=>{const m=MEAL[k%4][x.i];return `<div class="day ${x.id==t?'here':''}"><div><span class="big">${D[x.i]}</span><span class="sub">${x.md}</span>${x.off?`<span class="tag">${x.off}</span>`:''}</div><div><span class="sub">아침</span>${m.b}<span class="sub" style="margin-top:8px">점심</span>${dish(x)}${all?'':heat(m)}</div></div>`}).join('')}</section>`).join('')+`<p class="note">${P0.mealNote}</p>`},
lunch(){const x=DAYS[cur()],m=MEAL[x.w%4][x.i];return `<section class="card" style="margin-bottom:12px"><span class="sub">${label(x)} 점심</span><h2>${main(m)}</h2>${heat(m)}</section><ol class="steps">${EAT.map(t=>`<li><span>${t}</span></li>`).join('')}</ol><div class="warn"><h3>전자레인지에 넣으면 안 돼요</h3><p>금속 그릇, 포일, 껍데기째 삶은 달걀</p></div>`},
prep(){const w=week()=='all'?DAYS[cur()].w:week();return weekSeg(w)+DAYS.slice(w*5,w*5+5).map(x=>{const m=MEAL[w%4][x.i];return `<div class="day"><div><span class="big">${D[x.i]}</span><span class="sub">${x.md}</span>${x.off?`<span class="tag">${x.off}</span>`:''}</div><div>${dish(x)}${ck(x.id+'-eve',m.eve,'전날 저녁')}${ck(x.id+'-am',m.am,'출근 전')}</div></div>`}).join('')+`<p class="note">얕은 통에 1인분씩 나눠 빨리 식히고, 5℃ 이하 냉장고에 넣어 주세요.</p>`},
shop(){const w=week()=='all'?DAYS[cur()].w:week(),k=w%4,key=n=>`shop-${w}-${n.replace(/ /g,'_')}`,home=[...SHOP[k].at(-1)[1],...spice(k)];
 const hc=`<section class="card"><h3>집에 있는지 확인<span class="cnt" data-c></span></h3><p class="sub">없는 것만 사세요.</p>${home.map((t,j)=>ck(key(t),t,'','h'+j)).join('')}</section>`;
 return weekSeg(w)+seg([['dish','메뉴별'],['all','한 번에 보기']],sm,'mode')+`<p style="margin-bottom:14px">점심 2인분만 담았어요. ${sm=='dish'?'여러 메뉴에 쓰는 재료는 한 번 체크하면 같이 체크돼요. 살 때는 ‘한 번에 보기’의 합친 양을 보세요.':'한 주 메뉴의 양을 합친 목록이에요.'}</p><div class="two">`+
 (sm=='dish'?DAYS.slice(w*5,w*5+5).map(x=>`<section class="card"><h3><span>${D[x.i]} ${main(MEAL[k][x.i])}</span><span class="cnt" data-c></span></h3>${buy(k,x.i).filter(b=>!b.home).map((b,j)=>ck(key(b.n),b.t,'',x.i+'-'+j)).join('')}<p class="sub" style="margin-top:8px">집에 있는지 확인: ${[...buy(k,x.i).filter(b=>b.home).map(b=>b.n),...REC[k][x.i][1].map(nm).filter(n=>n!='물')].join(', ')}</p></section>`).join('')
 :SHOP[k].slice(0,-1).map(([n,a],i)=>`<section class="card"><h3>${n}<span class="cnt" data-c></span></h3>${a.map((t,j)=>ck(key(nm(t)),t,'',i+'-'+j)).join('')}</section>`).join(''))+hc+`</div><p class="note">산 날부터 이틀 안에 쓰지 않을 생고기와 생선은 냉동하고, 손질하기 하루 전에 냉장고로 옮겨 녹이세요.</p>`}};
for(const k of['kid1','kid2'])V[k]=()=>{const c=KID[k],i=DAYS[cur()].i;return seg([[0,'요일별 할 일'],[1,'과목별 전략']],tab[k],'tab-'+k)+(tab[k]?`<div class="two">${c.st.map(s=>`<section class="card ${c.c}"><h3>${s[0]}</h3><p><b>${s[1]}</b></p><p style="margin-top:6px">${s[2]}</p><p style="margin-top:10px"><b class="${c.c}c">잘되고 있다는 신호</b><br>${s[3]}</p></section>`).join('')}</div><p class="note">${c.sn}</p>`:`<div class="two">${c.day.map((d,n)=>`<section class="card ${c.c}"><h3>${D[n]}요일</h3><dl class="rows">${[...c.lab,c.aft].map((l,j)=>`<div><dt>${l}</dt><dd>${d[j]}</dd></div>`).join('')}</dl></section>`).join('')}</div><p class="note">${c.dn}</p>`)};
/* ───────── 칭찬스티커: 하루 공부 4가지를 다 체크하면 1장. checks에서 계산하고, 고른 모양과 선물만 notes에 저장 ───────── */
const stickers=(()=>{
/* 강아지·고양이 얼굴 (100x100) */
const q=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,o=(x,y,r,f,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}"/>`,ln=(d,c='#2b1510',w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const EYE={dot:c=>[35,65].map(x=>o(x,54,5,c||'#2b1510',6)+o(x+1.5,51.500,1.8,'#fff')).join(''),joy:()=>ln('M28 56q7-9 14 0M58 56q7-9 14 0','#2b1510',4),wink:()=>o(35,54,5,'#2b1510',6)+o(36.5,51.500,1.8,'#fff')+ln('M58 56q7-9 14 0','#2b1510',4),cat:()=>[35,65].map(x=>o(x,54,8,'#ffd84a')+o(x,54,2.800,'#2b1510',6.5)).join(''),cool:()=>q('M20 45h26v8a12 12 0 0 1-26 0zM54 45h26v8a12 12 0 0 1-26 0z','#2b1510')+ln('M20 47h60')+ln('M26 50l5 8M60 50l5 8','#8fb4ff',3)};
const blush=o(23,66,6,'#ff8f8f',4)+o(77,66,6,'#ff8f8f',4);
/* f 털색, e 귀색, m 주둥이색, y 눈, up 선 귀, x 얼굴 무늬, z 소품 */
const dog=({f,e,m='#fff',y='dot',up,x='',z=''})=>(up?q('M17 44L20 10 46 26zM83 44L80 10 54 26z',f)+q('M23 34l2-15 13 9zM77 34l-2-15-13 9z',e):'')+o(50,55,36,f,34)+x+(up?'':q('M24 22Q4 24 6 50q2 20 13 18 8-2 9-20l6-20zM76 22q20 2 18 28-2 20-13 18-8-2-9-20l-6-20z',e))+o(50,70,19,m,14)+EYE[y]()+blush+q('M43 74q7 5 14 0v7a7 7 0 0 1-14 0z','#f0607a')+ln('M50 66v6q-6 7-12 1M50 72q6 7 12 1')+q('M42 61q8-4 16 0-2 8-8 8t-8-8z','#2b1510')+z;
const cat=({f,e='#ffb3b3',y='dot',m='#fff',l='#2b1510',x='',z=''})=>q('M14 52L16 12 44 26zM86 52L84 12 56 26z',f)+q('M21 38l1-16 14 9zM79 38l-1-16-14 9z',e)+o(50,57,38,f,32)+x+o(43,70,9,m,7)+o(57,70,9,m,7)+EYE[y]()+blush+ln('M4 60l14 3M4 73l14-2M96 60l-14 3M96 73l-14-2',l,2.500)+ln('M50 67v3q-5 6-10 1M50 70q5 6 10 1')+q('M45 63h10l-5 6z','#e8607a')+z;
const heart=(x,y,k)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 8Q-10 0-8-6-4-12 0-5 4-12 8-6 10 0 0 8z" fill="#e8405a"/>`;
const STK=[
['해맑은 강아지',dog({f:'#f2b45c',e:'#c97a2b'})],
['치즈 고양이',cat({f:'#f7a043',x:ln('M50 27v13M39 28l2 10M61 28l-2 10M13 52l10 2M87 52l-10 2','#cf6a14',5)})],
['웃는 시바견',dog({f:'#e58a3c',e:'#7a3f17',up:1,y:'joy',x:o(31,70,14,'#fff',12)+o(69,70,14,'#fff',12)+o(36,41,4,'#fff',3)+o(64,41,4,'#fff',3)})],
['까만 고양이',cat({f:'#3a3547',e:'#e58aa0',y:'cat',m:'#5b5470',l:'#8d86a5',z:q('M30 88q20 8 40 0l-2 8q-18 6-36 0z','#c02a14')+o(50,93,5,'#ffc62e')})],
['점박이 강아지',dog({f:'#fbf4ec',e:'#6b4a3a',m:'#fff',y:'wink',x:o(35,52,14,'#a9765a',16)})],
['하트 고양이',cat({f:'#e9e6f2',y:'joy',z:heart(50,24,1.5)+heart(86,20,.8)+heart(14,20,.8)})],
['목도리 강아지',dog({f:'#cfa27a',e:'#8a5a38',y:'joy',z:q('M20 82q30 16 60 0v10q-30 14-60 0z','#2f7d4a')+q('M62 88l14-4 4 16H66z','#3f9d5c')})],
['왕관 고양이',cat({f:'#a7b3c9',x:ln('M13 52l10 2M87 52l-10 2','#6f7d99',5),z:q('M29 30L25 5l14 11L50 1l11 15L75 5l-4 25q-21-7-42 0z','#ffc62e')+o(50,20,4,'#c02a14')+o(36,22,2.500,'#1b4fb5')+o(64,22,2.500,'#1b4fb5')})],
['멋쟁이 푸들',dog({f:'#b5764b',e:'#8f5530',m:'#d9a27c',y:'cool',z:o(38,20,13,'#8f5530')+o(62,20,13,'#8f5530')+o(50,14,13,'#8f5530')})],
['삼색 고양이',cat({f:'#fff6ea',y:'wink',x:q('M14 52L16 12 44 26q-2 22-29 26z','#f7a043')+q('M86 52L84 12 56 26q4 24 30 26z','#4a3b3b')+q('M21 38l1-16 14 9zM79 38l-1-16-14 9z','#ffb3b3'),z:q('M50 90l-16-8v16zM50 90l16-8v16z','#e8405a')+o(50,90,5,'#c02a14')})],
['우주 강아지',o(50,52,48,'#e4ebfa')+o(50,53,42,'#27407f')+`<g transform="translate(13 15) scale(.74)">${dog({f:'#f2d3a0',e:'#c97a2b',y:'joy'})}</g>`+ln('M20 32q8-15 22-19','#fff',5)+q('M28 90h44v9H28z','#c02a14')+o(50,94.5,3,'#ffc62e')],
['파티 고양이',cat({f:'#f3c9a0',y:'joy',x:ln('M13 52l10 2M87 52l-10 2','#d9935a',5),z:q('M50 0l16 32q-16 6-32 0z','#7a4fd0')+ln('M42 18l14 5M38 27l20 4','#ffc62e',4)+o(50,3,5,'#ff7a9a')+o(12,14,3,'#ffc62e')+o(88,12,3,'#3f9d5c')+o(94,34,2.500,'#e8405a')+o(6,36,2.500,'#1b4fb5')})]
].map(([n,a])=>({n,s:`<svg class="stk" viewBox="-3 -3 106 108" aria-hidden="true">${a}</svg>`}));
IC.stickers=STK[0].s;
const studyDays=m=>DAYS.filter(x=>x.d.getMonth()+1==m&&!x.off);
const done=(id,k)=>T.filter((_,j)=>S.checks[`${id}-${k}-${j}`]).length;
const got=(x,k)=>!x.off&&x.id<=today()&&done(x.id,k)==T.length;
const total=k=>DAYS.filter(x=>got(x,k)).length,month=(k,m)=>studyDays(m).filter(x=>got(x,k)).length;
/* 처음 6가지, 5장 모을 때마다 2가지씩 열린다 */
const unlocked=k=>Math.min(STK.length,6+2*Math.floor(total(k)/5));
const pick=(id,k)=>{const v=S.notes[`stk-${id}-${k}`];return v>=0&&v!==''&&STK[v]?+v:null};
const art=(id,k)=>STK[pick(id,k)??DAYS.findIndex(x=>x.id==id)%6].s;
const picks=(id,k)=>`<div class="picks" role="group" aria-label="스티커 고르기">${STK.map((s,i)=>i<unlocked(k)?`<button type="button" data-pick="${i}" data-id="${id}" data-kid="${k}" aria-label="${s.n}" aria-pressed="${pick(id,k)===i}">${s.s}</button>`:`<span class="lock">${5*(Math.floor((i-6)/2)+1)}장</span>`).join('')}</div>`;
let sk=load('-kid','kid1'),smo=null,sel=null,had={};
const months=()=>[...new Set(DAYS.map(x=>x.d.getMonth()+1))];
const set=(e,h)=>{if(e._h!==h){const f=e.contains(document.activeElement)&&document.activeElement.dataset;e.innerHTML=e._h=h;
 if(f?.pick)$(`[data-pick="${f.pick}"]`,e)?.focus({preventScroll:true});else if(f?.cell)$(`[data-cell="${f.cell}"]`,e)?.focus({preventScroll:true})}};
const board=()=>{const days=DAYS.filter(x=>x.d.getMonth()+1==smo),n=month(sk,smo),all=studyDays(smo).length,t=today();
 return `<h3><span class="${KID[sk].c}c">${KID[sk].n} ${smo}월 스티커판</span></h3><p class="big">${n}장 / ${all}장</p><p>${n==all?'다 모았어요!':`선물까지 ${all-n}장 남았어요.`}</p>
 <div class="grid">${[...D].map(d=>`<span class="wd">${d}</span>`).join('')}${days.map(x=>{const c=done(x.id,sk),y=got(x,sk),a=`data-cell="${x.id}"`;
 return x.off?`<span class="cell off"><span class="spot">쉼</span>${x.md}</span>`:y?`<button type="button" class="cell got" ${a} aria-expanded="${sel==x.id}" aria-label="${x.md} ${STK[pick(x.id,sk)??DAYS.indexOf(x)%6].n} 스티커, 눌러서 바꾸기"><span class="spot">${art(x.id,sk)}</span>${x.md}</button>`
 :x.id>t?`<span class="cell next"><span class="spot"></span>${x.md}</span>`:`<button type="button" class="cell ${x.id==t?'now':'miss'}" ${a} aria-label="${x.md} ${T.length}개 중 ${c}개 했어요, 눌러서 할 일 보기"><span class="spot">${c}/${T.length}</span>${x.id==t?'오늘':x.md}</button>`}).join('')}</div>${sel&&got(DAYS.find(x=>x.id==sel),sk)?`<div class="won"><b>${DAYS.find(x=>x.id==sel).md} 스티커 바꾸기</b>${picks(sel,sk)}</div>`:''}`};
/* ── 축하: 이 기기에서 마지막 체크를 눌렀을 때만 ── */
let tap=false,mute=load('-mute',false),ctx=null,yt;
document.addEventListener('change',e=>{if(e.target.dataset?.k&&e.target.checked){tap=true;setTimeout(()=>tap=false)}});
/* 효과음은 파일 없이 만든다: [음 높이, 시작(초), 길이(초)] */
/* 아이폰은 무음 스위치가 켜져 있으면 웹 효과음을 막는다. 음악처럼 다루게 해서 들리게 한다. */
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
let out=null;
const play=a=>{if(mute)return;try{
 /* 전화나 다른 앱이 끊어 놓은 소리 장치는 버리고 새로 만든다 */
 if(ctx&&!['running','suspended'].includes(ctx.state)){ctx.close?.().catch(()=>{});ctx=null}
 if(!ctx){ctx=new(self.AudioContext||self.webkitAudioContext)();out=ctx.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=12;out.connect(ctx.destination)}
 ctx.resume()?.catch?.(()=>{});const t0=ctx.currentTime+.05;
 for(const[f,t,d]of a)for(const[h,v]of[[1,.5],[2,.18]]){const n=ctx.createOscillator(),v0=ctx.createGain(),t1=t0+t;n.type='triangle';n.frequency.value=f*h;
  v0.gain.setValueAtTime(.0001,t1);v0.gain.exponentialRampToValueAtTime(v,t1+.015);v0.gain.exponentialRampToValueAtTime(.0001,t1+d);n.connect(v0).connect(out);n.start(t1);n.stop(t1+d+.02)}}catch{}};
const DING=[[523,0,.25],[659,.11,.25],[784,.22,.25],[1047,.33,.7],[1568,.5,.5],[2093,.6,.6]],
 FAN=[[523,0,.18],[523,.15,.18],[523,.3,.18],[784,.45,.5],[659,.85,.25],[784,1.05,.25],[1047,1.25,1.2],[784,1.25,1.2],[1319,1.25,1.2],[2093,1.5,.8]],TICK=[[880,0,.12],[1319,.07,.18]];
const hush=()=>{clearTimeout(yt);$('#yay')?.remove()};
const paw=c=>`<svg viewBox="0 0 40 40" aria-hidden="true">${o(20,27,10,c,8)+o(7,18,4,c,5)+o(15,9,4,c,5)+o(25,9,4,c,5)+o(33,18,4,c,5)}</svg>`;
const cheer=(k,s,full)=>{hush();const e=document.createElement('div'),cs=['#f7932b','#ff7a9a','#ffc62e','#5c8cf0','#4fb573','#c86ad4'];e.id='yay';e.setAttribute('role','status');if(full)e.className='all';
 e.innerHTML=`<div class="fly" aria-hidden="true">${[...Array(full?28:16)].map((_,i,a)=>{const r=i/a.length*6.283+.2,d=30+i%3*9;return `<i style="--x:${(Math.cos(r)*d).toFixed(1)}vmin;--y:${(Math.sin(r)*d*1.25).toFixed(1)}vmin;--r:${i*47%360}deg;--d:${i%4*60}ms">${paw(cs[i%6])}</i>`}).join('')}</div><div class="hero-stk">${s}</div><p class="big">수고했어!</p><p class="who"></p>`;
 $('.who',e).textContent=KID[k].n+(full?', '+full:', 정말 멋지게 해냈어요');document.body.append(e);play(full?FAN:DING);yt=setTimeout(hush,full?5200:3400);e.addEventListener('click',hush)};
addEventListener('keydown',e=>{if(e.key=='Escape')hush()});addEventListener('hashchange',hush);
/* sync()가 부를 때마다 화면의 스티커 자리를 다시 채운다 */
function stick(){
 $$('[data-won]').forEach(e=>{const[k,...r]=e.dataset.won.split('_'),id=r[0],x=DAYS.find(q=>q.id==id),y=got(x,k),key=k+id,m=x.d.getMonth()+1,left=studyDays(m).length-month(k,m);
  const fresh=y&&had[key]===false;had[key]=y;
  set(e,y?`<div class="top"><span class="art">${art(id,k)}</span><span><b>오늘 공부 끝! 스티커 1장</b><span class="sub">${left?`${m}월 선물까지 ${left}장 남았어요.`:`${m}월 스티커를 다 모았어요!`}</span></span></div>${picks(id,k)}<a href="#stickers" data-go="${k}" data-m="${m}">스티커판 보기</a>`.replace('오늘',id==today()?'오늘':x.md):x.id>today()&&done(id,k)==T.length?`<span class="sub">${x.md}이 되면 스티커가 붙어요.</span>`:'');
  if(fresh){$('.art',e)?.classList.add('pop');if(tap)cheer(k,art(id,k),left?'':`${m}월 스티커를 다 모았어요!`)}});
 $$('[data-board]').forEach(e=>set(e,board()));
 $$('[data-full]').forEach(e=>{const f=month(sk,smo)==studyDays(smo).length,gift=(S.notes[`gift-${sk}-${smo}`]||'').trim();
  e.textContent='';e._h=null;if(f){const h=document.createElement('h2'),p=document.createElement('p');h.textContent=`${KID[sk].n}, ${smo}월 스티커를 다 모았어요!`;p.textContent=gift?`약속한 선물: ${gift}`:'부모님과 선물을 정해 보세요.';e.append(h,p)}});
 $$('[data-stk]').forEach(e=>e.textContent=Object.keys(KID).map(k=>`${KID[k].n} ${total(k)}장`).join(' · '))}
TOP.stickers=['칭찬스티커','<span data-stk></span>'];
V.stickers=()=>{sk=load('-kid',sk);if(!KID[sk])sk='kid1';smo??=DAYS[cur()].d.getMonth()+1;const s=(a,on,w)=>`<div class="seg">${a.map(([v,t])=>`<button type="button" data-${w}="${v}" aria-pressed="${v==on}">${t}</button>`).join('')}</div>`,n=`gift-${sk}-${smo}`;
 return s(Object.entries(KID).map(([k,c])=>[k,c.n]),sk,'skid')+s(months().map(m=>[m,m+'월']),smo,'smo')+`<div class="full" data-full role="status"></div><div class="two"><section class="card board ${KID[sk].c}" data-board></section><section class="card"><h3>${smo}월 선물</h3><p>${smo}월 스티커 ${studyDays(smo).length}장을 다 모으면 받을 선물이에요.</p><textarea id="${n}" data-n="${n}" rows="2" aria-label="${KID[sk].n} ${smo}월 선물" placeholder="예: 갖고 싶은 책, 놀이공원 가기"></textarea><h3 style="margin-top:20px">모으는 방법</h3><p>하루 공부 4가지를 다 체크하면 스티커가 1장 생겨요. 못 한 날은 나중에 마저 하면 그날 스티커를 받을 수 있어요.</p><p style="margin-top:8px">5장 모을 때마다 새 스티커가 2가지씩 열려요.</p><div class="seg" style="margin:16px 0 0"><button type="button" data-mute="1" aria-pressed="${!mute}">${mute?'효과음 꺼짐':'효과음 켜짐'}</button></div></section></div>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-mute],[data-pick],[data-cell],[data-skid],[data-smo],[data-go]');if(!b)return;const d=b.dataset;
 if(d.pick){put('notes',`stk-${d.id}-${d.kid}`,d.pick);sync();$(`[data-won="${d.kid}_${d.id}"] .art, [data-cell="${d.id}"] .spot`)?.classList.add('pop');play(TICK);return}
 if(d.mute){mute=!mute;store('-mute',mute);b.setAttribute('aria-pressed',!mute);b.textContent=mute?'효과음 꺼짐':'효과음 켜짐';if(!mute)play(DING);return}
 if(d.go){sk=d.go;store('-kid',sk);smo=+d.m;sel=null;return}
 if(d.cell){if(got(DAYS.find(x=>x.id==d.cell),sk)){sel=sel==d.cell?null:d.cell;return stick()}
  stickers.jump=d.cell;location.hash='#today';return}
 if(d.skid){sk=d.skid;store('-kid',sk)}else smo=+d.smo;
 sel=null;flush();draw();$(d.skid?`[data-skid="${sk}"]`:`[data-smo="${smo}"]`)?.focus({preventScroll:true})});
/* 다른 기능이 쓰는 그림과 소리. won은 직접 누른 체크처럼 축하를 띄운다. */
return{stick,done,got,art,jump:null,pic:STK,play,DING,TICK,muted:()=>mute,unmute:()=>{mute=false;store('-mute',false)},heard:()=>ctx?.state=='running',won:f=>{tap=true;try{f()}finally{tap=false}}}})();
/* ───────── 독서 기록장, 단어 카드, 응원 한마디, 공부 타이머 ─────────
   모두 notes에 글자로 저장한다. 지운 것은 빈 글자로 남긴다.
   book-아이-번호  {y:book|copy|write, t:제목, x:글, d:날짜}
   words-아이-번호 {t:이름, d:날짜, w:[[영어,뜻],…]}   miss-words-아이-번호 [처음에 틀린 영어,…]
   oops-아이-월요일날짜 [[영어,뜻,그 주에 모른다고 한 횟수],…]
   cheer-날짜-mom|dad-all|kid1|kid2  글
   타이머는 이 기기에만 둔다(-timer). */
const extra=(()=>{
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const read=k=>{try{return JSON.parse(S.notes[k]||'null')}catch{return null}};
const rows=p=>Object.keys(S.notes).filter(k=>k.startsWith(p)).map(k=>({k,v:read(k)})).filter(r=>r.v&&r.v.d).sort((a,b)=>a.v.d+a.k<b.v.d+b.k?1:-1);
const md=d=>{const[,m,q]=String(d).split('-');return +m+'/'+ +q};
const newKey=p=>`${p}-${kid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`;
/* 저장소는 5000자까지 받는다. 넘는 글을 보내면 다른 저장까지 막히므로 여기서 막는다. */
const save=(k,v)=>{const s=JSON.stringify(v);if(s.length>5000)return false;put('notes',k,s);return true};
let kid=load('-kid','kid1'),open=null,sure=null,more=10;
const btn=(act,v,t,c='')=>`<button type="button" class="${c}" data-act="${act}" data-v="${esc(v)}">${t}</button>`;
const pill=(a,on,act)=>`<div class="seg">${a.map(([v,t])=>`<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${v==on}">${t}</button>`).join('')}</div>`;
const kids=()=>{kid=load('-kid','kid1');if(!KID[kid])kid='kid1';return pill(Object.entries(KID).map(([k,c])=>[k,c.n]),kid,'kid')};
const del=k=>btn('del',k,sure==k?'정말 지우기':'지우기','line');
const fill=(e,h)=>{if(e._h===h)return;const f=e.contains(document.activeElement)?document.activeElement.dataset:null;e.innerHTML=e._h=h;
 if(f?.act)$$(`[data-act="${f.act}"]`,e).find(b=>b.dataset.v==f.v)?.focus({preventScroll:true})};
/* ── 적던 글: 남기기 전에도 이 기기에 남아 있다 ── */
let dr=load('-draft',{});
const draft=p=>dr[`${p}-${kid}`]??={};
const keepDraft=()=>store('-draft',dr);
/* ── 독서 기록장 ── */
const KIND={book:['책','책 제목','한 줄 느낌',2],copy:['필사','책 제목','옮겨 적은 부분. 공책에 썼다면 비워도 돼요.',6],write:['글쓰기','제목','내 생각 쓰기',6]};
const SPINE=['#1b4fb5','#83298f','#c02a14','#2f7d4a','#8f4508','#27507a'];
const hash=t=>[...t].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7);
const books=()=>rows(`book-${kid}-`);
const entry=r=>`<div class="ent"><b>${esc(r.v.t)}</b><span class="sub">${md(r.v.d)} ${KIND[r.v.y]?.[0]||''}</span>${r.v.x?`<p class="txt">${esc(r.v.x)}</p>`:''}<div class="acts">${btn('edit',r.k,'고치기','line')}${del(r.k)}</div></div>`;
const shelf=()=>{const b=books().filter(r=>r.v.y=='book'),s=b.find(r=>r.k==open);
 return `<h3><span class="${KID[kid].c}c">${KID[kid].n} 책장</span><span class="cnt">${b.length}권</span></h3>${b.length?`<div class="shelf">${[...b].reverse().map((r,i)=>{const h=hash(r.v.t);return `<button type="button" data-act="open" data-v="${r.k}" aria-expanded="${open==r.k}" aria-label="${esc(r.v.t)}" style="height:${156+h%4*10}px;background:${SPINE[i%6]}"><span>${esc(r.v.t)}</span></button>`}).join('')}</div>${s?entry(s):'<p class="sub">책을 누르면 적은 느낌이 보여요.</p>'}`:'<p>첫 책을 기다리고 있어요.</p>'}`};
const papers=()=>{const b=books().filter(r=>r.v.y!='book');
 return `<h3>필사와 글쓰기<span class="cnt">${b.length}개</span></h3>${b.length?b.slice(0,more).map(r=>`<button type="button" class="row" data-act="open" data-v="${r.k}" aria-expanded="${open==r.k}"><span>${esc(r.v.t)}</span><span class="sub">${md(r.v.d)} ${KIND[r.v.y]?.[0]||''}</span></button>${open==r.k?entry(r):''}`).join('')+(b.length>more?`<div class="acts">${btn('more','','더 보기','line')}</div>`:''):'<p>필사한 글과 목요일 글쓰기가 여기에 모여요.</p>'}`};
V.books=()=>{const k=kids(),d=draft('books'),y=KIND[d.y]?d.y:'book',[,t,x,n]=KIND[y];
 return k+`<div class="two"><form class="card ${KID[kid].c}" data-form="books"><h3>${d.id?'고치기':'새로 적기'}</h3>${pill(Object.entries(KIND).map(([v,a])=>[v,a[0]]),y,'type')}
 <label class="fld">${t}<input type="text" data-d="t" maxlength="80" autocomplete="off" list="titles"></label><datalist id="titles">${[...new Set(books().filter(r=>r.v.y!='write').map(r=>r.v.t))].map(v=>`<option value="${esc(v)}">`).join('')}</datalist>
 <label class="fld">${y=='write'?'글':y=='copy'?'필사':'느낌'}<textarea data-d="x" rows="${n}" maxlength="3000" placeholder="${x}"></textarea></label>
 <div class="acts"><button type="submit" class="main">${d.id?'고친 내용 남기기':y=='book'?'책장에 꽂기':'남기기'}</button>${d.id?btn('cancel','books','취소','line'):''}</div></form>
 <section class="card" data-x="shelf"></section></div><section class="card" style="margin-top:16px" data-x="papers"></section>`};
/* ── 단어 카드 ── */
const KO='(?:(?:n|v|vt|vi|a|ad|adj|adv|prep|conj|pron)\\.\\s*|[~(\\[<…]\\s*|\\d+[.)]?\\s*)*[가-힣].*';
const R1=new RegExp(`^(.*?\\S)(?:\\s*[,:=–-]\\s*|\\s+)(${KO})$`),R2=/^([^가-힣]+)([가-힣].*)$/;
const parse=t=>{const w=[],bad=[];for(let l of String(t||'').split('\n')){l=l.trim().replace(/^\d+[.)]\s*/,'');if(!l)continue;const m=R1.exec(l)||R2.exec(l);if(m&&/[a-z]/i.test(m[1])&&!/[가-힣]/.test(m[1]))w.push([m[1].trim(),m[2].trim()]);else bad.push(l)}return{w,bad}};
const sets=()=>rows(`words-${kid}-`).filter(r=>Array.isArray(r.v.w)&&r.v.w.length);
const missed=r=>{const m=read('miss-'+r.k)||[];return r.v.w.filter(w=>m.includes(w[0]))};
const card=(k,w)=>({k,en:w[0],ko:w[1]});
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let game=null,face=load('-face','en');
const deal=(name,cards)=>{game={kid,name,all:cards.length,q:mix(cards),i:0,up:false,miss:[],round:1,right:0}};
const mark=(c,ok)=>{const key='miss-'+c.k,m=read(key)||[],has=m.includes(c.en);if(ok==has)put('notes',key,JSON.stringify(ok?m.filter(x=>x!=c.en):[...m,c.en]))};
/* 주간 요약에 쓸 횟수. 많이 틀린 것부터 100개까지만 둔다. */
const oops=c=>{const key=`oops-${game.kid}-${DAYS[weekOf(today())*5].id}`,a=read(key)||[],o=a.find(x=>x[0]==c.en);if(o){o[1]=c.ko;o[2]++}else a.push([c.en,c.ko,1]);
 a.sort((x,y)=>y[2]-x[2]);let b=a.slice(0,100);while(!save(key,b)&&b.length)b=b.slice(0,-10)};
/* 발음은 기기에 들어 있는 목소리를 쓴다. 카카오톡 같은 앱 안의 브라우저에는 없을 수 있어서, 안 나오면 알려 준다. */
let said=null,sayt;
const talk=t=>{const q=self.speechSynthesis,no=()=>say(/KAKAOTALK|NAVER|Instagram|; wv\)/i.test(navigator.userAgent)?'이 앱 안에서는 발음이 나오지 않아요. 메뉴에서 ‘다른 브라우저로 열기’를 눌러 주세요.':'이 기기에서 영어 발음을 읽지 못했어요. 핸드폰의 글자 읽어주기(TTS) 설정에 영어가 있는지 봐 주세요.');
 if(!q||!self.SpeechSynthesisUtterance)return no();
 try{if(q.speaking||q.pending)q.cancel();q.resume();const u=said=new SpeechSynthesisUtterance(t),v=q.getVoices().filter(v=>/^en/i.test(v.lang));
  u.lang='en-US';u.rate=.85;u.volume=1;const best=v.find(v=>/^en[-_]US/i.test(v.lang)&&v.localService)||v.find(v=>v.localService)||v[0];if(best){u.voice=best;u.lang=best.lang.replace('_','-')}
  clearTimeout(sayt);sayt=setTimeout(no,4000);u.onstart=()=>clearTimeout(sayt);u.onerror=e=>{if(said==u&&!['interrupted','canceled'].includes(e.error)){clearTimeout(sayt);no()}};
  q.speak(u)}catch{no()}};
try{speechSynthesis.getVoices()}catch{}
const list=()=>{const a=sets(),n=a.reduce((s,r)=>s+missed(r).length,0);
 return (n?`<section class="card full"><h3>다시 볼 단어 ${n}개</h3><p>처음에 몰랐던 단어만 모았어요. 다음에 한 번에 맞히면 빠져요.</p><div class="acts">${btn('miss','','틀린 단어만 외우기','main')}</div></section>`:'')
 +(a.length?a.map(r=>{const m=missed(r).length;return `<section class="card ${KID[kid].c}" style="margin-bottom:12px"><h3>${esc(r.v.t)}<span class="cnt">${r.v.w.length}개</span></h3><p class="sub">${md(r.v.d)}${m?`, 다시 볼 단어 ${m}개`:''}</p><div class="acts">${btn('deal',r.k,'외우기','main')}${btn('editw',r.k,'고치기','line')}${del(r.k)}</div></section>`}).join(''):`<section class="card"><h3>아직 단어가 없어요</h3><p>학원에서 받은 단어를 적으면 카드가 만들어져요.</p></section>`)};
const table=()=>{const g=game,c=g.q[g.i];
 if(!c)return g.miss.length?`<section class="card fin"><div class="pic">${stickers.pic[1].s}</div><h2>${g.miss.length}개만 더 보면 돼요</h2><p>${g.q.length}개 중 ${g.q.length-g.miss.length}개를 맞혔어요.</p><div class="acts">${btn('again','','틀린 단어만 다시','main')}${btn('quit','','그만하기','line')}</div></section>`
 :`<section class="card fin"><div class="pic">${stickers.pic[7].s}</div><h2>${g.all}개를 모두 외웠어요!</h2><p>한 번에 맞힌 단어는 ${g.right}개예요.</p><div class="acts">${btn('quit','','단어장으로','main')}</div></section>`;
 const en=(face=='en')!=g.up,o=g.up?[c.en,c.ko]:[face=='en'?c.en:c.ko];
 return `<div class="step"><div class="sub">${esc(g.name)}${g.round>1?', 틀린 단어':''}</div><b class="cnt">${g.i+1}/${g.q.length}</b>${btn('quit','','그만하기')}</div>
 <button type="button" class="flip ${g.up?'up':''} ${KID[g.kid].c}" data-act="flip" data-v=""><span class="w" ${en?'lang="en"':''}>${esc(g.up?(en?c.en:c.ko):o[0])}</span><span class="sub">${g.up?esc(en?c.ko:c.en):'뜻을 떠올린 뒤 눌러서 뒤집기'}</span></button>
 <div class="acts mid">${face=='en'||g.up?btn('talk',c.en,'소리 듣기','line'):''}${g.up?btn('no','','몰랐어요','line')+btn('yes','','알았어요','main'):''}</div>`};
V.words=()=>{const k=kids();if(game&&game.kid!=kid)game=null;const d=draft('words');
 return game?'<div data-x="table" aria-live="polite"></div>':k+`<div class="two"><div><div data-x="list"></div></div><form class="card" data-form="words"><h3>${d.id?'단어 고치기':'새 단어 넣기'}</h3><label class="fld">이름<input type="text" data-d="t" maxlength="40" autocomplete="off" placeholder="${new Date().getMonth()+1}월 ${new Date().getDate()}일 단어"></label>
 <label class="fld">단어와 뜻을 한 줄에 하나씩<textarea data-d="x" rows="8" autocapitalize="off" spellcheck="false" placeholder="apple 사과&#10;look for 찾다"></textarea></label><p class="sub" data-x="counted" role="status"></p>
 <div class="acts"><button type="submit" class="main">${d.id?'고친 내용 남기기':'카드 만들기'}</button>${d.id?btn('cancel','words','취소','line'):''}</div><h3 style="margin-top:20px">카드 앞면</h3>${pill([['en','영어 먼저'],['ko','뜻 먼저']],face,'face')}</form></div>`};
const counted=()=>{const p=parse(draft('words').x);return p.w.length||p.bad.length?`${p.w.length}개 단어를 알아봤어요.${p.bad.length?` 뜻을 함께 적어 주세요: ${esc(p.bad.slice(0,3).join(', '))}${p.bad.length>3?` 외 ${p.bad.length-3}줄`:''}`:''}`:''};
/* ── 응원 한마디 ── */
const WHO={mom:'엄마',dad:'아빠'};let from=load('-from','mom'),cd=null;
const cheers=id=>Object.keys(WHO).flatMap(w=>['all',...Object.keys(KID)].map(k=>[w,k,(S.notes[`cheer-${id}-${w}-${k}`]||'').trim()])).filter(a=>a[2]);
/* 반짝이: [왼쪽 %, 위 %, 크기, 늦게 시작(초), 색] */
const GLIT=`<span class="glit" aria-hidden="true">${[[3,10,18,0,'#ffb400'],[17,72,13,.9,'#ff6fae'],[38,4,12,1.5,'#7c8cff'],[62,80,15,.5,'#ffb400'],[80,6,16,1.1,'#ff6fae'],[92,58,20,.3,'#ffb400'],[95,18,11,1.8,'#7c8cff']].map(([x,y,z,d,c])=>`<svg viewBox="0 0 20 20" style="left:${x}%;top:${y}%;width:${z}px;animation-delay:-${d}s"><path d="M10 0q1.500 8.500 10 10-8.500 1.500-10 10-1.500-8.500-10-10 8.500-1.500 10-10z" fill="${c}"/></svg>`).join('')}</span>`;
const bubble=id=>{const a=cheers(id);return a.length?`<div class="chz">${GLIT}<span class="pic">${stickers.pic[5].s}</span><div>${a.map(([w,k,t])=>`<p><small>${WHO[w]}가${KID[k]?` ${KID[k].n}에게`:''}</small><span class="txt">${esc(t)}</span></p>`).join('')}</div></div>`:''};
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
V.cheer=()=>{const t=today(),m=plus(1),n=DAYS.find(x=>x.id>m&&!x.off),days=[[t,'오늘 '+md(t)],[m,'내일 '+md(m)]];
 /* 내일 공부가 없으면 다음 공부하는 날도 미리 적을 수 있다 */
 if(n&&!DAYS.some(x=>x.id==m&&!x.off))days.push([n.id,`${n.md} ${D[n.i]}요일`]);
 if(!days.some(x=>x[0]==cd))cd=t;if(!WHO[from])from='mom';
 return pill(days,cd,'cd')+pill(Object.entries(WHO),from,'from')+`<p style="margin-bottom:14px">적어 두면 그날 메인화면과 오늘 할 일에 보여요. 저장은 저절로 돼요.</p><div class="two">${[['all','둘 다에게','card'],...Object.entries(KID).map(([k,c])=>[k,c.n+'에게','card '+c.c])].map(([k,l,c])=>{const key=`cheer-${cd}-${from}-${k}`;return `<section class="${c}"><h3><label for="${key}">${l}</label></h3><textarea id="${key}" data-n="${key}" rows="3" maxlength="300" placeholder="예: 점심 맛있게 먹고 이따 만나!"></textarea></section>`}).join('')}</div>`};
/* ── 주간 요약: 체크, 독서 기록, 단어 카드에서 계산한다. 한 주는 월요일부터 일요일까지. ── */
/* 방학 전에 적은 것은 첫 주에, 끝난 뒤에 적은 것은 마지막 주에 넣는다 */
const weekOf=d=>{let w=0;while(w<7&&DAYS[(w+1)*5].id<=d)w++;return w};
let wk=null;
const sun=w=>{const d=new Date(DAYS[w*5].d);d.setDate(d.getDate()+6);return d.getMonth()+1+'/'+d.getDate()};
const report=(k,w)=>{const c=KID[k],ds=DAYS.slice(w*5,w*5+5),on=ds.filter(x=>!x.off),n=on.reduce((s,x)=>s+stickers.done(x.id,k),0),st=on.filter(x=>stickers.got(x,k)).length,t=today(),
 mine=p=>rows(`${p}-${k}-`).filter(r=>weekOf(r.v.d)==w).reverse(),b=mine('book'),bk=b.filter(r=>r.v.y=='book'),pp=b.filter(r=>r.v.y!='book'),
 nw=mine('words').reduce((s,r)=>s+(Array.isArray(r.v.w)?r.v.w.length:0),0),bad=read(`oops-${k}-${ds[0].id}`)||[],
 item=r=>`<li><b>${esc(r.v.t)}</b> <span class="sub">${md(r.v.d)}${r.v.y=='book'?'':' '+(KIND[r.v.y]?.[0]||'')}${r.v.y=='book'&&r.v.x?' · '+esc(r.v.x):''}</span></li>`;
 return `<section class="card wkly ${c.c}"><h3><span class="${c.c}c">${c.n}</span><span class="cnt">스티커 ${st}장</span></h3>
 <h4>한 공부 <span class="cnt">${n}/${on.length*T.length}</span></h4><div class="grid">${ds.map(x=>{const d=stickers.done(x.id,k);return `<span class="cell ${x.off?'off':stickers.got(x,k)?'got':x.id>t?'next':x.id==t?'now':'miss'}">${D[x.i]}<span class="spot">${x.off?'쉼':stickers.got(x,k)?stickers.art(x.id,k):x.id>t&&!d?'':d+'/'+T.length}</span></span>`}).join('')}</div>
 <dl class="rows">${c.lab.map((l,j)=>`<div><dt>${l.replace(/\s*\d+\s*분/,'')}</dt><dd>${on.length}일 중 ${on.filter(x=>S.checks[`${x.id}-${k}-${j}`]).length}일</dd></div>`).join('')}</dl>
 <h4>읽은 책 <span class="cnt">${bk.length}권</span></h4>${bk.length?`<ul>${bk.map(item).join('')}</ul>`:'<p class="sub">이번 주에 적은 책이 없어요.</p>'.replace('이번',w==weekOf(t)?'이번':'이')}
 ${pp.length?`<h4>필사와 글쓰기 <span class="cnt">${pp.length}개</span></h4><ul>${pp.map(item).join('')}</ul>`:''}
 <h4>자주 틀린 단어</h4>${bad.length?`<ul class="bad">${bad.slice(0,10).map(([e,o,m])=>`<li><span><b lang="en">${esc(e)}</b> ${esc(o)}</span><span class="cnt">${+m}번</span></li>`).join('')}</ul>${bad.length>10?`<p class="sub">이 밖에 ${bad.length-10}개가 더 있어요.</p>`:''}`:'<p class="sub">단어 카드에서 ‘몰랐어요’를 누른 단어가 여기에 모여요.</p>'}${nw?`<p class="sub">새로 넣은 단어 ${nw}개</p>`:''}</section>`};
const weekly=()=>{const w=wk??weekOf(today());return `<div class="step">${btn('wk',w-1,'이전').replace('<button',w?'<button':'<button disabled')}<div><h2>${w+1}주차</h2><span class="sub">${DAYS[w*5].md}~${sun(w)}</span></div>${btn('wk',w+1,'다음').replace('<button',w<7?'<button':'<button disabled')}</div><div class="two">${Object.keys(KID).map(k=>report(k,w)).join('')}</div>`};
V.weekly=()=>{wk=null;return '<div data-x="weekly"></div>'};
/* 일요일 저녁 5시부터 메뉴의 설명이 바뀐다 */
const ready=()=>{const n=new Date(),t=today();return n.getDay()==0&&n.getHours()>=17&&t>DAYS[0].id&&t<=iso(new Date(DAYS.at(-1).d.getTime()+2.5*864e5))?weekOf(t)+1+'주차 요약이 나왔어요':'한 공부, 읽은 책, 틀린 단어'};
/* ── 공부 타이머: 시간은 계획의 '40분'과 시작 시각에서 읽는다 ── */
const mins=(k,j)=>+(/(\d+)\s*분/.exec(KID[k].lab[j])||[])[1]||0;
const clock=t=>{const[h,m]=t.split(':');return h*60+ +m};
const rest=(k,j)=>{const a=KID[k].T||T;return a[j+1]?Math.min(60,Math.max(0,clock(a[j+1])-clock(a[j])-mins(k,j))):0};
const task=(k,id,j)=>{const x=DAYS.find(q=>q.id==id);return x?KID[k].day[x.i][j]:''};
const next=(k,id)=>T.findIndex((_,j)=>!S.checks[`${id}-${k}-${j}`]);
let tm=load('-timer',{}),lock=null,bell=null;
for(const k in tm)if(tm[k].on!=today())delete tm[k];
const left=t=>Math.max(0,t.left??t.end-Date.now());
const mmss=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
/* 화면이 꺼지면 소리를 낼 수 없어서, 재는 동안은 화면을 켜 둔다 */
const awake=async()=>{const on=Object.values(tm).some(t=>t.left==null);try{if(on&&!document.hidden){if(!lock||lock.released)lock=await navigator.wakeLock?.request('screen')}else if(!on&&lock){await lock.release();lock=null}}catch{}};
const run=(k,id,j,m,br)=>{tm[k]={id,j,br:!!br,end:Date.now()+m*6e4,on:today()};store('-timer',tm);stickers.play(stickers.DING);if(stickers.muted()&&!br)say('효과음이 꺼져 있어 끝나도 소리가 나지 않아요. 칭찬스티커 화면에서 켤 수 있어요.');awake();show()};
const stop=k=>{delete tm[k];store('-timer',tm);awake();show()};
const dock=document.createElement('div');dock.id='tm';document.body.append(dock);
function show(){if(!P0.title||$('#login')){dock.innerHTML=dock._h='';return}
 const a=Object.keys(tm).filter(k=>KID[k]);
 fill(dock,a.map(k=>{const t=tm[k];return `<div class="${t.br?'br':''}"><span><small>${KID[k].n}</small>${t.br?'쉬는 시간':esc(task(k,t.id,t.j))}</span><b data-left="${k}"></b>${btn('hold',k,t.left==null?'멈춤':'계속')}${btn('stop',k,sure=='t'+k?'정말 끝내기':'그만')}</div>`}).join(''));
 document.body.style.paddingBottom=a.length?dock.offsetHeight+12+'px':'';document.body.style.setProperty('--dock',dock.offsetHeight+'px');
 a.forEach(k=>{const e=$(`[data-left="${k}"]`,dock),s=mmss(left(tm[k]));if(e.textContent!=s)e.textContent=s});
 $$('[data-act=go]').forEach(b=>{const[id,k,j]=b.dataset.v.split('_'),t=tm[k],on=t&&!t.br&&t.id==id&&t.j==j;b.classList.toggle('on',!!on);b.textContent=on?'재는 중':mins(k,+j)+'분 시작'})}
/* 누를 때까지 6초마다 여섯 번 울린다 */
let rep;const alarm=()=>{stickers.play([0,1.3,2.6].flatMap(s=>stickers.DING.map(([f,a,d])=>[f,a+s,d])));try{navigator.vibrate?.([400,200,400,200,400])}catch{}};
/* 끝남 알림. 두 아이가 함께 끝나면 하나씩 보여 준다. */
function ring(){if(bell||!P0.title||$('#login'))return;const k=Object.keys(tm).find(k=>KID[k]&&tm[k].left==null&&tm[k].end<=Date.now());if(!k)return;
 const t=tm[k],r=rest(k,t.j),n=next(k,t.id),l=KID[k].lab[t.j].replace(/\s*\d+\s*분/,'');
 bell={k,...t,n,r};
 const[h,p,b]=t.br?['쉬는 시간 끝!',n<0?'오늘 공부를 다 했어요.':`이제 ${task(k,t.id,n)} 할 차례예요.`,n<0?'':btn('bnext','',`${mins(k,n)}분 시작`,'main')]
 :[r?'쉬는 시간이에요!':'시간이 다 됐어요!',`${l}${/[가-힣]$/.test(l)&&(l.charCodeAt(l.length-1)-44032)%28?'을':'를'} 다 했나요?`,btn('bdone','',r?`다 했어요, ${r}분 쉬기`:'다 했어요','main')+btn('bmore','','5분 더 하기','line')];
 const e=document.createElement('div');e.id='bell';e.setAttribute('role','alertdialog');e.setAttribute('aria-labelledby','bellh');
 e.innerHTML=`<div class="pic">${stickers.pic[t.br?0:(t.j%2?3:6)].s}</div><p class="who">${KID[k].n}</p><p class="big" id="bellh">${h}</p><p>${esc(p)}</p><div class="acts mid">${b}${btn('bclose','','닫기','line')}</div>`;
 document.body.append(e);arcade.pause();$('button',e).focus();alarm();let c=1;clearInterval(rep);rep=setInterval(()=>{if(!bell||++c>6)return clearInterval(rep);alarm()},6000)}
const unring=()=>{clearInterval(rep);$('#bell')?.remove();const b=bell;bell=null;stop(b.k);return b};
const finish=b=>{const go=()=>stickers.won(()=>{put('checks',`${b.id}-${b.k}-${b.j}`,true);sync()});
 if(location.hash=='#today'){if(DAYS[at].id!=b.id){at=DAYS.findIndex(x=>x.id==b.id);draw()}go()}
 else{stickers.jump=b.id;addEventListener('hashchange',go,{once:true});location.hash='#today'}};
setInterval(()=>{if(Object.keys(tm).length){show();ring()}},500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){awake();show();ring()}});
/* ── 누르기 ── */
const redo=()=>{draw()};
const ACT={
kid(v){kid=v;store('-kid',v);open=sure=null;more=10;game=null;redo()},
type(v){draft('books').y=v;keepDraft();redo()},
open(v){open=open==v?null:v;paint()},more(){more+=20;paint()},
del(v){if(sure!=v){sure=v;return paint()}sure=null;for(const p of['books','words'])if(draft(p).id==v){dr[`${p}-${kid}`]={};keepDraft()}put('notes',v,'');if(v.startsWith('words-')&&S.notes['miss-'+v])put('notes','miss-'+v,'');redo()},
edit(v){const d=draft('books'),r=read(v);if(!r)return;if(!d.id&&((d.t||'')+(d.x||'')).trim())return say('적던 글을 먼저 남겨 주세요.');dr['books-'+kid]={id:v,y:r.y,t:r.t,x:r.x,d:r.d};keepDraft();redo();$('[data-form]').scrollIntoView({block:'center'})},
editw(v){const d=draft('words'),r=read(v);if(!r)return;if(!d.id&&(d.x||'').trim())return say('적던 단어를 먼저 카드로 만들어 주세요.');dr['words-'+kid]={id:v,t:r.t,d:r.d,x:r.w.map(w=>w.join(' ')).join('\n')};keepDraft();redo();$('[data-form]').scrollIntoView({block:'center'})},
cancel(v){dr[`${v}-${kid}`]={};keepDraft();redo()},
face(v){face=v;store('-face',v);redo()},
deal(v){const r=sets().find(r=>r.k==v);if(r){deal(r.v.t,r.v.w.map(w=>card(r.k,w)));redo();scrollTo(0,0)}},
miss(){deal('다시 볼 단어',sets().flatMap(r=>missed(r).map(w=>card(r.k,w))));redo();scrollTo(0,0)},
flip(){game.up=!game.up;paint()},talk,
yes(){step(true)},no(){step(false)},
again(){Object.assign(game,{q:mix(game.miss),miss:[],i:0,up:false,round:game.round+1});paint()},
quit(){game=null;redo()},wk(v){wk=+v;paint()},
from(v){flush();from=v;store('-from',v);redo()},cd(v){flush();cd=v;redo()},
go(v){const[id,k,j]=v.split('_'),t=tm[k];if(t&&!t.br)return t.id==id&&t.j==j?0:say('먼저 재고 있는 타이머를 끝내 주세요.');run(k,id,+j,mins(k,+j))},
hold(k){const t=tm[k];if(!t)return;if(t.left==null)t.left=left(t);else{t.end=Date.now()+t.left;delete t.left}store('-timer',tm);awake();show()},
stop(k){if(sure!='t'+k){sure='t'+k;return show()}sure=null;stop(k)},
bdone(){const b=unring();finish(b);if(b.r)run(b.k,b.id,b.j,b.r,true)},
bmore(){const b=unring();run(b.k,b.id,b.j,5)},
bnext(){const b=unring();run(b.k,b.id,b.n,mins(b.k,b.n))},
bclose(){unring()},
hear(){stickers.unmute();alarm();setTimeout(()=>say(stickers.heard()?'안 들리면 무음을 끄고, 소리가 나는 동안 음량 버튼을 올려 주세요.':'이 브라우저가 소리를 막고 있어요. 크롬이나 사파리로 열어 주세요.'),600)}};
const step=ok=>{const c=game.q[game.i];if(!c||!game.up)return;if(game.round==1){mark(c,ok);if(ok)game.right++}if(!ok){game.miss.push(c);oops(c)}game.i++;game.up=false;if(game.i==game.q.length&&!game.miss.length)stickers.play(stickers.DING);paint();$('.flip')?.focus({preventScroll:true})};
document.addEventListener('click',e=>{const g=e.target.closest('[data-kidgo]');if(g){kid=g.dataset.kidgo;store('-kid',kid);open=null;return}
 const b=e.target.closest('[data-act]');if(!b){if(sure){sure=null;paint();show()}return}
 const{act,v}=b.dataset;if(!['del','stop'].includes(act))sure=null;
 if(Object.keys(tm).length)stickers.play([]);/* 새로 연 뒤에도 알림 소리가 나게 준비한다 */
 ACT[act](v);const q=$$(`#app [data-act="${act}"]`).find(x=>x.dataset.v==v);if(q&&document.activeElement==document.body)q.focus({preventScroll:true})});
document.addEventListener('input',e=>{const f=e.target.dataset?.d;if(!f)return;draft(e.target.closest('[data-form]').dataset.form)[f]=e.target.value;keepDraft();paint()});
document.addEventListener('submit',e=>{const p=e.target.dataset?.form;if(!p)return;e.preventDefault();const d=draft(p),t=(d.t||'').trim(),x=(d.x||'').trim();
 if(p=='books'){const y=KIND[d.y]?d.y:'book';
  if(!t)return say(y=='write'?'제목을 적어 주세요.':'책 제목을 적어 주세요.');if(!x&&y!='copy')return say(y=='book'?'한 줄 느낌도 적어 주세요.':'글을 적어 주세요.');
  const k=d.id||newKey('book');if(!save(k,{y,t,x,d:d.d||today()}))return say('글이 너무 길어요. 두 번으로 나눠 남겨 주세요.');
  dr['books-'+kid]={y};open=y=='book'?k:null;say(y=='book'?'책장에 꽂았어요.':'남겼어요.')}
 else{const w=parse(x);if(w.bad.length)return say('뜻이 없는 줄이 있어요: '+w.bad[0]);if(!w.w.length)return say('단어와 뜻을 적어 주세요.');
  const n=new Date();if(!save(d.id||newKey('words'),{t:t||`${n.getMonth()+1}월 ${n.getDate()}일 단어`,d:d.d||today(),w:w.w}))return say('단어가 너무 많아요. 두 묶음으로 나눠 주세요.');
  dr['words-'+kid]={};say(`단어 ${w.w.length}개를 남겼어요.`)}
 keepDraft();document.activeElement?.blur();redo()});
/* ── 화면 채우기: sync()가 부른다 ── */
const X={shelf,papers,list,table,counted,weekly,ready};
function paint(){$$('[data-x]').forEach(e=>fill(e,X[e.dataset.x]()));
 $$('[data-d]').forEach(e=>{const v=draft(e.closest('[data-form]').dataset.form)[e.dataset.d]||'';if(e!==document.activeElement&&e.value!=v)e.value=v});
 $$('[data-cheer]').forEach(e=>fill(e,bubble(e.dataset.cheer||today())));
 $$('[data-read]').forEach(e=>e.textContent=Object.keys(KID).map(k=>`${KID[k].n} ${rows(`book-${k}-`).filter(r=>r.v.y=='book').length}권`).join(' · '));show()}
IC.books=g(P('M3 40h42v5H3z','#8f4508'),P('M6 12h9v28H6z','#1b4fb5'),P('M16 6h9v34h-9z','#c02a14'),P('M26 14h8v26h-8z','#2f7d4a'),P('M35 15l7-2 4 26-7 1z','#83298f'),P('M6 17h9v3H6zM16 12h9v3h-9z','#fff'));
IC.words=g('<rect x="13" y="5" width="30" height="24" rx="4" fill="#ffc06a" transform="rotate(8 28 17)"/>','<rect x="4" y="16" width="34" height="26" rx="4" fill="#1b4fb5"/>',`<path d="M12 35l5-13 5 13M14 31h6M27 35v-7a3 3 0 0 1 5 0v7" stroke="#fff" ${ST.replace('3.5','3')}/>`);
IC.cheer=g(P('M5 7h38a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H24l-9 8v-8H5a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z','#f7932b'),P('M24 31q-13-8-10-15 4-6 10 0 6-6 10 0 3 7-10 15z','#c02a14'));
IC.weekly=g('<rect x="6" y="8" width="36" height="36" rx="5" fill="#2f7d4a"/>','<rect x="11" y="19" width="26" height="20" rx="2" fill="#fff"/>',P('M15 31h4v5h-4zM22 27h4v9h-4zM29 22h4v14h-4z','#f7932b'),`<path d="M15 5v7M33 5v7" stroke="#2b1510" ${ST}/>`);
TOP.weekly=['주간 요약','<span data-x="ready"></span>'];TOP.books=['독서 기록장','<span data-read></span>'];TOP.words=['영어 단어 카드','뒤집으며 외우기'];TOP.cheer=['응원 한마디','엄마 아빠가 아이들에게'];
return{paint,busy:()=>!!(game||bell||$('#gm')||Object.keys(tm).length),hear:()=>`<div class="acts mid">${btn('hear','','타이머 소리 들어보기','line')}</div>`,go:(id,k,j)=>mins(k,j)?btn('go',`${id}_${k}_${j}`,mins(k,j)+'분 시작','tgo'):''}})();
/* ───────── 게임 ─────────
   게임 내용은 공개하지 않는다. family_games 테이블에 두고 로그인한 뒤에만 받아 온다.
   화면 가득 띄우지만 앱은 뒤에 그대로 있어서 타이머와 저장이 계속된다. */
const PLAY=['game','door','pull','dragon','pyemun','escape','duo'];
/* 가로로 하는 게임. 핸드폰을 눕히면 머리줄을 감추고 화면을 다 쓴다. */
const WIDE=['pyemun'];
const arcade=(()=>{
/* true면 오늘 공부를 다 체크한 아이만 열 수 있다. 공부가 없는 날은 늘 열린다. */
const AFTER_STUDY=false;
let on=null;
const day=()=>DAYS.find(x=>x.id==today()&&!x.off);
const open=()=>!AFTER_STUDY||!day();
/* 한 번 받은 게임은 이 기기에 두고 연다. 바뀌었으면 새로 받아서 열고, 3초 안에 확인이 안 되면 둔 것을 열고 뒤에서 받아 다음번에 쓴다. */
try{localStorage.removeItem(LS+'-game')}catch{}
const shelf=()=>caches.open(LS+'-games').catch(()=>null),row=(k,c)=>sb.from('family_games').select(c).eq('name',k).maybeSingle();
const down=async k=>{const{data}=await row(k,'html,updated_at');if(!data?.html)return null;
 try{await(await shelf())?.put('game-'+k,new Response(data.html,{headers:{'x-at':data.updated_at}}))}catch{}return data.html};
const get=async k=>{let hit=null;try{hit=await(await shelf())?.match('game-'+k)}catch{}if(!hit)return down(k);
 const isNew=row(k,'updated_at').then(({data})=>!!data&&data.updated_at!=hit.headers.get('x-at'),()=>false),next=isNew.then(n=>n?down(k):null).catch(()=>null);
 if(await Promise.race([isNew,new Promise(r=>setTimeout(r,3000,false))])){const h=await next;if(h)return h}return hit.text()};
const fill=async(d,k)=>{const p=$('p',d);p.textContent='게임을 불러오고 있어요.';$('.main',d).hidden=true;const h=await get(k).catch(()=>null);
 if(!d.isConnected)return;if(!h){p.textContent='게임을 불러오지 못했어요. 인터넷을 확인해 주세요.';$('.main',d).hidden=false;return}
 const f=document.createElement('iframe');f.title=TOP[k][0];f.srcdoc=h;f.addEventListener('load',()=>{f.contentWindow.focus();if(WIDE.includes(k))watch(d,f.contentDocument)});$('.ld',d).replaceWith(f)};
/* 게임 안에 메뉴 창(.scr)이 없으면 하는 중이다. 그동안은 메인 단추와 타이머 줄도 감춘다. */
const watch=(d,g)=>{const set=()=>d.classList.toggle('play',!!g.getElementById('hud')&&!g.querySelector('.scr'));new MutationObserver(set).observe(g.body,{childList:true});set()};
/* 전체 화면은 손가락으로 누른 순간에만 켤 수 있다. 아이폰은 지원하지 않아 가로로 돌린 화면만 꽉 채운다. 알림과 타이머도 보이게 문서 전체를 키운다. */
const touch=matchMedia('(pointer:coarse)'),full=async()=>{if(!document.fullscreenEnabled||!touch.matches)return;try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch{}};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"],[data-full]');if(a&&(a.matches('[data-full]')||open()&&WIDE.includes(a.hash.slice(1))))full()});
/* draw()가 부를 때마다 맞춘다. 이미 떠 있으면 건드리지 않아서 하던 판이 이어진다. */
const show=()=>{const k=location.hash.slice(1);let e=$('#gm');if(!PLAY.includes(k))on=null;else if(open())on=k;
 if(e&&e.dataset.g!=on){e.remove();e=null}if(!WIDE.includes(on)&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});if(!on||on!=k||e)return;
 const d=document.createElement('div');d.id='gm';d.dataset.g=k;const w=WIDE.includes(k);d.classList.toggle('wide',w);d.innerHTML=`<header class="bar"><div class="wrap">${$('#app .home').outerHTML}<h2>${TOP[k][0]}</h2>${w?`<small>가로로 돌려 주세요</small>${document.fullscreenEnabled&&touch.matches?'<button type="button" data-full>전체 화면</button>':''}`:''}</div></header><div class="ld"><p role="status"></p><button type="button" class="main" hidden>다시 불러오기</button></div>`;
 document.body.append(d);$('.main',d).addEventListener('click',()=>fill(d,k));fill(d,k)};
const gate=()=>Object.entries(KID).map(([k,c])=>{const n=stickers.done(day().id,k),y=n==T.length;return `<section class="card ${c.c}"><h3><span class="${c.c}c">${c.n}</span><span class="cnt">${n}/${T.length}</span></h3><p>${y?'오늘 공부 끝! 이제 놀 수 있어요.':`${T.length-n}가지만 더 하면 열려요.`}</p><div class="acts">${y?'<button type="button" class="main" data-play="1">게임 하기</button>':'<a class="line" href="#today">할 일 보기</a>'}</div></section>`}).join('');
TOP.game=['스텔스 스트라이크','2045년 전투기 게임'];TOP.door=['안 열리는 문','표정 읽고 문 열기'];TOP.pull=['당겨!','아기 호랑이 줄다리기'];TOP.dragon=['용 됐다!','여의주 배달 달리기'];TOP.pyemun=['폐문','무서움 주의! 추격 탈출 게임'];TOP.escape=['사라진 보물 열쇠','2~4명이 함께 하는 방탈출'];TOP.duo=['용 됐다! 둘이서','둘이 대전, 힘 모아 보스전'];
IC.game=g(P('M24 3l4 14 17 13v5l-16-3-2 6 5 5v2H16v-2l5-5-2-6-16 3v-5l17-13z','#1b4fb5'),P('M24 3l4 14 17 13v5l-16-3-2 6 5 5v2h-8z','#5c8cf0'),P('M24 12q3 5 0 11-3-6 0-11z','#ffc62e'),P('M20 45h8l-4 3z','#f7932b'));
IC.door=g('<rect x="8" y="3" width="32" height="42" rx="3" fill="#7a4a2c"/>','<rect x="12" y="7" width="24" height="38" rx="2" fill="#f7932b"/>',C(19,20,4.5,'#fff'),C(29,20,4.5,'#fff'),C(20,21,2,'#2b1510'),C(28,21,2,'#2b1510'),C(24,28,2.5,'#ffd84a'),`<path d="M14 13l7 3M34 13l-7 3M18 37q6-6 12 0" stroke="#2b1510" ${ST.replace('3.5','2.5')}/>`);
IC.pull=g(C(11,12,6,'#f7932b'),C(37,12,6,'#f7932b'),C(24,23,17,'#f7932b'),C(24,30,8,'#fff'),C(17,21,2.5,'#2b1510'),C(31,21,2.5,'#2b1510'),`<path d="M24 7v6M18 8l1 5M30 8l-1 5M21 31q3 3 6 0" stroke="#2b1510" ${ST.replace('3.5','2.5')}/>`,C(24,27,2,'#c02a14'),`<path d="M3 43h42" stroke="#a8683f" stroke-width="5" stroke-linecap="round"/><path d="M11 40l3 6M23 40l3 6M35 40l3 6" stroke="#fff0dc" stroke-width="1.5"/>`);
IC.dragon=g(`<path d="M5 41q9 3 11-7t9-11 10-9" stroke="#2f7d4a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M6 43q9 1 12-8t9-10" stroke="#ffd84a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M29 6l2-5M37 5l4-4" stroke="#a8683f" ${ST}/>`,C(33,13,9,'#2f7d4a'),C(31,11,2.8,'#fff'),C(38,11,2.8,'#fff'),C(31.5,11.5,1.4,'#2b1510'),C(38.5,11.5,1.4,'#2b1510'),`<path d="M31 18q4 3 8-1" stroke="#fff0dc" stroke-width="2" fill="none" stroke-linecap="round"/>`,C(38,35,7,'#ffc62e'),C(36,33,2.2,'#fff'));
IC.pyemun=g('<rect x="7" y="3" width="34" height="42" rx="2" fill="#3a3f45"/>','<rect x="12" y="8" width="24" height="37" fill="#0b0f12"/>',P('M12 8l15 5v32H12z','#6b4a3a'),C(23,28,1.8,'#ffc62e'),C(30.5,19,1.8,'#ff5a3a'),C(34.5,19,1.8,'#ff5a3a'));
IC.escape=g('<path d="M9 45V19a15 15 0 0 1 30 0v26z" fill="#8a5be0"/>','<path d="M14 45V20a10 10 0 0 1 20 0v25z" fill="#a272e8"/>','<path d="M24 14a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM22 27h4v13h-4zM26 32h5v3.5h-5zM26 37h4v3h-4z" fill="#ffc62e" fill-rule="evenodd"/>');
IC.duo=g(`<path d="M9 14L6 6M19 14l3-8M29 14l-3-8M39 14l3-8" stroke="#a8683f" ${ST}/>`,C(14,21,11,'#2f7d4a'),C(34,21,11,'#3d7fd6'),C(10.5,19,3,'#fff'),C(18,19,3,'#fff'),C(30,19,3,'#fff'),C(37.5,19,3,'#fff'),C(11,19.5,1.5,'#2b1510'),C(18.5,19.5,1.5,'#2b1510'),C(29.5,19.5,1.5,'#2b1510'),C(37,19.5,1.5,'#2b1510'),`<path d="M10 26q4 3 8 0M30 26q4 3 8 0" stroke="#fff0dc" stroke-width="2" fill="none" stroke-linecap="round"/>`,C(24,38,7.5,'#ffd84a'),C(21.5,35.5,2.2,'#fff'));
for(const k of PLAY)V[k]=()=>open()?'':'<p style="margin-bottom:14px">오늘 공부 4가지를 다 체크하면 열려요.</p><div class="two" data-gate></div>';
document.addEventListener('click',e=>{if(e.target.closest('[data-play]')){on=location.hash.slice(1);show()}});
return{show,gates:()=>$$('[data-gate]').forEach(e=>{const h=day()?gate():'';if(e._h!==h)e.innerHTML=e._h=h}),
 /* 타이머가 울리면 게임 안의 일시정지를 누른다. 창(#panel)이 떠 있으면 이미 멈춘 것이고, 또 누르면 풀린다. #pz가 없는 게임은 창이 가려질 때(blur) 스스로 멈춘다. */
 pause:()=>{try{const g=$('#gm iframe')?.contentDocument,p=g?.getElementById('panel'),z=g?.getElementById('pz');if(!z)g?.defaultView.dispatchEvent(new Event('blur'));else if(!p||p.hidden)z.click()}catch{}}}})();
function home(){const x=DAYS[cur()],m=MEAL[x.w%4][x.i];return `<header class="hero"><div class="wrap"><h1 tabindex="-1">${P0.title}</h1><p>공부와 식단, 보고 싶은 주제를 누르세요.</p></div>${ART.replace('<g class="peek">','<g class="peek">'+stickers.pic[4].s.replace('class="stk"','x="98" y="126" width="88" height="88"'))}</header>
<div class="now"><div class="wrap"><a href="#today"><span><small>${rel(x)} · ${label(x)}</small><span class="big" style="display:block">점심은 ${main(m)}</span></span><span class="go">할 일 보기</span></a></div></div><div class="wrap topc" data-cheer></div>
<main class="wrap"><section class="group"><h2>공부</h2><div class="tiles five">${EDU.map(tile).join('')}</div></section><section class="group"><h2>식단</h2><div class="tiles">${FOOD.map(tile).join('')}</div></section><section class="group"><h2>놀이</h2><div class="tiles${PLAY.length%3?'':' five'}">${PLAY.map(tile).join('')}</div></section></main><footer class="wrap">${P0.foot}</footer>`}
let last=null;
/* 글을 쓰는 중에는 화면을 새로 그리지 않는다 */
const typing=()=>!!document.activeElement?.matches('textarea,input[type=text]');
function draw(){const k=location.hash.slice(1),ok=!!TOP[k],r=ok?k:'home';
 $('#app').innerHTML=ok?`<header class="bar"><div class="wrap"><a class="home" href="#home"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" stroke="currentColor" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>메인</a><h1 tabindex="-1">${TOP[k][0]}</h1></div></header><main class="page wrap">${V[k]()}</main><nav class="more wrap" aria-label="다른 주제">${['today',...EDU,...FOOD,...PLAY].filter(x=>x!=k).map(x=>`<a href="#${x}">${TOP[x][0]}</a>`).join('')}</nav><footer class="wrap where"></footer>`:home();
 sync();if(last!==null&&last!==r){scrollTo(0,0);$('h1').focus({preventScroll:true})}last=r;arcade.show()}
addEventListener('hashchange',()=>{flush();if(location.hash=='#today'){at=stickers.jump?DAYS.findIndex(x=>x.id==stickers.jump):cur();stickers.jump=null}draw()});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const{a,v}=b.dataset;
 if(a=='day')at=Math.min(DAYS.length-1,Math.max(0,at+ +v));else if(a=='mode')sm=v;else if(a=='week')mw=v=='all'?v:+v;else tab[a.slice(4)]=+v;
 draw();$(`button[data-a="${a}"][data-v="${v}"]`)?.focus({preventScroll:true})});
document.addEventListener('change',e=>{const k=e.target.dataset?.k;if(k){put('checks',k,e.target.checked);sync()}});
let nt={};const flush=()=>{for(const k in nt){clearTimeout(nt[k]);delete nt[k];put('notes',k,S.notes[k])}};
document.addEventListener('input',e=>{const k=e.target.dataset?.n;if(!k)return;S.notes[k]=e.target.value;keep();clearTimeout(nt[k]);nt[k]=setTimeout(()=>{delete nt[k];put('notes',k,S.notes[k])},700)});
document.addEventListener('focusout',flush);
let seen=today();document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(seen!=today()){seen=today();at=cur();if(!typing())draw()}});
/* ───────── 들어오기 ───────── */
function login(msg=''){
 $('#app').innerHTML=`<main class="login"><form id="login"><h1>우리집 방학 계획</h1><p>가족 비밀번호를 넣으면 이 기기에서는 계속 열려 있어요.</p>
 <input type="text" name="username" autocomplete="username" value="family" hidden>
 <label for="pw">가족 비밀번호</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" required>
 <label class="show"><input type="checkbox" id="show"> 비밀번호 보기</label>
 <button type="submit">들어가기</button><p id="err" role="alert"></p></form>${ART}</main>`;
 $('#err').textContent=msg;
 $('#show').addEventListener('change',e=>{$('#pw').type=e.target.checked?'text':'password'});
 $('#login').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('#login button');b.disabled=true;$('#err').textContent='';
  const{error}=await sb.auth.signInWithPassword({email:CONFIG.email,password:$('#pw').value});
  if(error){b.disabled=false;$('#err').textContent=error.status==400?'비밀번호가 맞지 않아요.':error.status==429?'여러 번 틀렸어요. 잠시 뒤에 다시 해 주세요.':'연결하지 못했어요. 인터넷을 확인해 주세요.';return}
  open();
 });
}
let channel=null;
async function plan(){
 const saved=load('-plan',null),{data,error}=await sb.from('family_plan').select('data').eq('id',1).maybeSingle();
 if(!data)return error?'계획을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요.':'이 비밀번호로는 계획을 볼 수 없어요.';
 if(!P0.title||JSON.stringify(data.data)!=JSON.stringify(saved)){store('-plan',data.data);setPlan(data.data);if(!typing())draw()}
 return '';
}
async function open(){
 S=load('-state',S);wait=load('-wait',{});
 const saved=load('-plan',null);
 if(saved){setPlan(saved);draw()}else{const bad=await plan();if(bad)return login(bad)}
 if(!channel)channel=sb.channel('family').on('postgres_changes',{event:'*',schema:'public',table:'family_state'},p=>{if(p.new?.kind){take(p.new);keep();sync()}}).subscribe(st=>{if(st=='SUBSCRIBED')pull()});
 send();pull();if(saved)plan();
}
const again=()=>{if(channel&&!document.hidden){send();pull()}};
addEventListener('online',again);document.addEventListener('visibilitychange',again);
/* 앱이 새로 올라오면 다시 연다. 홈 화면에 둔 앱은 닫지 않는 한 예전 화면이 남기 때문이다.
   글을 쓰거나 타이머, 단어 카드를 쓰는 중에는 다음번에 한다. */
const files=c=>Promise.all([location.pathname,'app.js'].map(u=>fetch(u,{cache:c}).then(r=>r.ok?r.text():Promise.reject())));
let mine=files('force-cache').catch(()=>null),asked=0;
async function fresh(){
 if(document.hidden||Date.now()-asked<60000)return;asked=Date.now();
 try{const a=await mine;if(!a){mine=files('no-cache').catch(()=>null);return}
  const b=await files('no-cache');
  if(a.join()==b.join()||typing()||extra.busy()||Date.now()-load('-fresh',0)<300000)return;
  flush();store('-fresh',Date.now());location.reload()}catch{}
}
fresh();document.addEventListener('visibilitychange',fresh);setInterval(fresh,300000);
/* 실시간 연결이 끊겨도 늦게라도 맞춘다 */
setInterval(again,60000);
sb.auth.getSession().then(({data})=>data.session?open():login());
