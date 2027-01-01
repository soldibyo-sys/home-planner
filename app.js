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
function sync(){$$('input[data-k]').forEach(e=>e.checked=!!val('checks',e.dataset.k));$$('textarea[data-n]').forEach(e=>{if(e!==document.activeElement)e.value=val('notes',e.dataset.n)||''});count();stickers.stick();where()}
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
const EDU=['kid1','kid2','morning','math','meeting','stickers'],FOOD=['meals','lunch','prep','shop'];
const tile=k=>`<a class="tile ${KID[k]?.c||''}" href="#${k}">${IC[k]}<span><b>${TOP[k][0]}</b><small>${TOP[k][1]}</small></span></a>`;
/* ───────── 그림 ───────── */
const tang=(x,y,r)=>`<ellipse cx="${x+3}" cy="${y+r*.9}" rx="${r}" ry="${r*.28}" fill="#7a3a10" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ff7a1a"/><path d="M${x-r*.7} ${y-r*.2}a${r*.8} ${r*.8} 0 0 1 ${r*.7}-${r*.55}" stroke="#ffc27a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x} ${y-r}q${r*.6}-${r*.6} ${r}-${r*.1}q-${r*.6} ${r*.4}-${r} ${r*.1}z" fill="#2f7d4a"/>`;
const flakes=[[330,40],[362,78],[398,30],[440,66],[476,34],[500,92],[350,118],[462,112],[420,100]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('');
const ART=`<svg viewBox="0 0 800 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="눈 오는 창가 책상 위의 책과 귤, 김이 나는 그릇">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#23386f"/><stop offset="1" stop-color="#6b7fc0"/></linearGradient><clipPath id="win"><rect x="306" y="12" width="216" height="168"/></clipPath></defs>
<rect x="294" y="0" width="240" height="192" rx="6" fill="#fff3e0"/><g clip-path="url(#win)"><rect x="306" y="12" width="216" height="168" fill="url(#sky)"/><path d="M300 150q60-40 120-12t110-10v60H300z" fill="#dfe6fb"/><path d="M300 168q70-24 130-6t100-8v40H300z" fill="#fff"/><circle cx="462" cy="146" r="20" fill="#fff"/><circle cx="462" cy="118" r="13" fill="#fff"/><path d="M449 127h26v6h-26z" fill="#c02a14"/><circle cx="458" cy="116" r="1.8" fill="#222"/><circle cx="467" cy="116" r="1.8" fill="#222"/><path d="M463 120l12 2-12 2z" fill="#ff7a1a"/>${flakes}</g><path d="M410 12h8v168h-8z" fill="#fff3e0"/>
<path d="M0 200h800v50H0z" fill="#a4521a"/><path d="M0 200h800v9H0z" fill="#c96f2b"/>
<path d="M196 196h118v18H196z" fill="#1b4fb5"/><path d="M304 199h10v12h-10z" fill="#fff"/><path d="M206 176h104v20H206z" fill="#83298f"/><path d="M206 179h9v14h-9z" fill="#fff"/><path d="M200 158h98v18h-98z" fill="#c02a14"/><path d="M288 161h10v12h-10z" fill="#fff"/><path d="M196 208h122v8H196z" fill="#5e2b0b" opacity=".5"/>
<path d="M236 158l52-14 3 8-40 6z" fill="#ffd24d"/><path d="M288 144l12 1-9 7z" fill="#2b1510"/>
${tang(372,176,24)}${tang(420,172,27)}${tang(396,148,25)}<path d="M340 178h108l-14 42h-80z" fill="#7a3f17"/><path d="M340 178h108l-3 10H343z" fill="#99541f"/><path d="M352 198h86M356 209h78" stroke="#5e2b0b" stroke-width="3"/>
${tang(492,206,21)}
<path d="M548 178h104q0 42-34 42h-36q-34 0-34-42z" fill="#fff3e0"/><path d="M618 220q34 0 34-42h-22q0 34-26 42z" fill="#e8cfae"/><ellipse cx="600" cy="178" rx="52" ry="11" fill="#c02a14"/><ellipse cx="590" cy="177" rx="13" ry="4" fill="#ffd24d"/><ellipse cx="617" cy="179" rx="10" ry="3.500" fill="#2f7d4a"/>
<path d="M578 156q-12-16 0-30t0-28M604 152q-12-16 0-30t0-28M630 156q-12-16 0-30t0-28" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
</svg>`;
/* ───────── 화면 ───────── */
const V={
today(){const x=DAYS[at],m=MEAL[x.w%4][x.i],n=DAYS[at+1];let ev='';
 if(n){const y=new Date(n.d);y.setDate(y.getDate()-1);ev=`<div><dt>${y.getMonth()+1}/${y.getDate()}(${'일월화수목금토'[y.getDay()]}) 저녁</dt><dd>${MEAL[n.w%4][n.i].eve}<span class="sub">${n.md} ${MEAL[n.w%4][n.i].l} 준비</span></dd></div>`}
 return `<div class="step"><button type="button" data-a="day" data-v="-1" ${at?'':'disabled'}>이전</button><div><h2>${label(x)}</h2><span class="sub">${rel(x)} · ${x.w+1}주차${x.off?' · '+x.off:''}</span></div><button type="button" data-a="day" data-v="1" ${n?'':'disabled'}>다음</button></div>
 ${x.off?`<p class="note" style="margin:0 0 16px">${x.off}이라 공부 계획은 쉬어요.</p>`:`<div class="two">${Object.entries(KID).map(([k,c])=>`<section class="card ${c.c}"><h3><span class="${c.c}c">${c.n}</span><span class="cnt" data-c></span></h3>${T.map((_,j)=>ck(`${x.id}-${k}-${j}`,c.day[x.i][j],(c.T||T)[j]+' · '+c.lab[j])).join('')}<dl class="rows"><div><dt>${c.aft}</dt><dd>${c.day[x.i][4]}</dd></div></dl><div class="won" data-won="${k}_${x.id}" aria-live="polite"></div></section>`).join('')}</div>`}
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
const play=a=>{if(mute)return;try{ctx??=new(self.AudioContext||self.webkitAudioContext)();ctx.resume();const t0=ctx.currentTime+.03;
 for(const[f,t,d]of a)for(const[h,v]of[[1,.2],[2,.05]]){const n=ctx.createOscillator(),v0=ctx.createGain(),t1=t0+t;n.type='triangle';n.frequency.value=f*h;
  v0.gain.setValueAtTime(.0001,t1);v0.gain.exponentialRampToValueAtTime(v,t1+.015);v0.gain.exponentialRampToValueAtTime(.0001,t1+d);n.connect(v0).connect(ctx.destination);n.start(t1);n.stop(t1+d+.02)}}catch{}};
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
V.stickers=()=>{if(!KID[sk])sk='kid1';smo??=DAYS[cur()].d.getMonth()+1;const s=(a,on,w)=>`<div class="seg">${a.map(([v,t])=>`<button type="button" data-${w}="${v}" aria-pressed="${v==on}">${t}</button>`).join('')}</div>`,n=`gift-${sk}-${smo}`;
 return s(Object.entries(KID).map(([k,c])=>[k,c.n]),sk,'skid')+s(months().map(m=>[m,m+'월']),smo,'smo')+`<div class="full" data-full role="status"></div><div class="two"><section class="card board ${KID[sk].c}" data-board></section><section class="card"><h3>${smo}월 선물</h3><p>${smo}월 스티커 ${studyDays(smo).length}장을 다 모으면 받을 선물이에요.</p><textarea id="${n}" data-n="${n}" rows="2" aria-label="${KID[sk].n} ${smo}월 선물" placeholder="예: 갖고 싶은 책, 놀이공원 가기"></textarea><h3 style="margin-top:20px">모으는 방법</h3><p>하루 공부 4가지를 다 체크하면 스티커가 1장 생겨요. 못 한 날은 나중에 마저 하면 그날 스티커를 받을 수 있어요.</p><p style="margin-top:8px">5장 모을 때마다 새 스티커가 2가지씩 열려요.</p><div class="seg" style="margin:16px 0 0"><button type="button" data-mute="1" aria-pressed="${!mute}">${mute?'효과음 꺼짐':'효과음 켜짐'}</button></div></section></div>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-mute],[data-pick],[data-cell],[data-skid],[data-smo],[data-go]');if(!b)return;const d=b.dataset;
 if(d.pick){put('notes',`stk-${d.id}-${d.kid}`,d.pick);sync();$(`[data-won="${d.kid}_${d.id}"] .art, [data-cell="${d.id}"] .spot`)?.classList.add('pop');play(TICK);return}
 if(d.mute){mute=!mute;store('-mute',mute);b.setAttribute('aria-pressed',!mute);b.textContent=mute?'효과음 꺼짐':'효과음 켜짐';if(!mute)play(DING);return}
 if(d.go){sk=d.go;smo=+d.m;sel=null;return}
 if(d.cell){if(got(DAYS.find(x=>x.id==d.cell),sk)){sel=sel==d.cell?null:d.cell;return stick()}
  stickers.jump=d.cell;location.hash='#today';return}
 if(d.skid){sk=d.skid;store('-kid',sk)}else smo=+d.smo;
 sel=null;flush();draw();$(d.skid?`[data-skid="${sk}"]`:`[data-smo="${smo}"]`)?.focus({preventScroll:true})});
return{stick,jump:null}})();
function home(){const x=DAYS[cur()],m=MEAL[x.w%4][x.i];return `<header class="hero"><div class="wrap"><h1 tabindex="-1">${P0.title}</h1><p>공부와 식단, 보고 싶은 주제를 누르세요.</p></div>${ART}</header>
<div class="now"><div class="wrap"><a href="#today"><span><small>${rel(x)} · ${label(x)}</small><span class="big" style="display:block">점심은 ${main(m)}</span></span><span class="go">할 일 보기</span></a></div></div>
<main class="wrap"><section class="group"><h2>공부</h2><div class="tiles five">${EDU.map(tile).join('')}</div></section><section class="group"><h2>식단</h2><div class="tiles">${FOOD.map(tile).join('')}</div></section></main><footer class="wrap">${P0.foot}</footer>`}
let last=null;
function draw(){const k=location.hash.slice(1),ok=!!TOP[k],r=ok?k:'home';
 $('#app').innerHTML=ok?`<header class="bar"><div class="wrap"><a class="home" href="#home"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" stroke="currentColor" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>메인</a><h1 tabindex="-1">${TOP[k][0]}</h1></div></header><main class="page wrap">${V[k]()}</main><nav class="more wrap" aria-label="다른 주제">${['today',...EDU,...FOOD].filter(x=>x!=k).map(x=>`<a href="#${x}">${TOP[x][0]}</a>`).join('')}</nav><footer class="wrap where"></footer>`:home();
 sync();if(last!==null&&last!==r){scrollTo(0,0);$('h1').focus({preventScroll:true})}last=r}
addEventListener('hashchange',()=>{flush();if(location.hash=='#today'){at=stickers.jump?DAYS.findIndex(x=>x.id==stickers.jump):cur();stickers.jump=null}draw()});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const{a,v}=b.dataset;
 if(a=='day')at=Math.min(DAYS.length-1,Math.max(0,at+ +v));else if(a=='mode')sm=v;else if(a=='week')mw=v=='all'?v:+v;else tab[a.slice(4)]=+v;
 draw();$(`button[data-a="${a}"][data-v="${v}"]`)?.focus({preventScroll:true})});
document.addEventListener('change',e=>{const k=e.target.dataset?.k;if(k){put('checks',k,e.target.checked);sync()}});
let nt={};const flush=()=>{for(const k in nt){clearTimeout(nt[k]);delete nt[k];put('notes',k,S.notes[k])}};
document.addEventListener('input',e=>{const k=e.target.dataset?.n;if(!k)return;S.notes[k]=e.target.value;keep();clearTimeout(nt[k]);nt[k]=setTimeout(()=>{delete nt[k];put('notes',k,S.notes[k])},700)});
document.addEventListener('focusout',flush);
let seen=today();document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(seen!=today()){seen=today();at=cur();if(document.activeElement?.tagName!='TEXTAREA')draw()}});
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
 if(!P0.title||JSON.stringify(data.data)!=JSON.stringify(saved)){store('-plan',data.data);setPlan(data.data);if(document.activeElement?.tagName!='TEXTAREA')draw()}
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
/* 실시간 연결이 끊겨도 늦게라도 맞춘다 */
setInterval(again,60000);
sb.auth.getSession().then(({data})=>data.session?open():login());
