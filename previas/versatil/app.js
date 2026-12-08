{
const WA='5533999497787';
const KEY='vs_previa_v1', BAGK='vs_sacola_v1', SZK='vs_tam_v1';
const GR={l:['P','M','G','GG'],n:['38','40','42','44','46'],u:['Único']};
const CATS=['Camisetas','Polos','Regatas','Shorts','Camisas','Calças'];
const BRANDS=['Calvin Klein','Ellus','Aramis','Ogochi','John John','King&Joe','Democrata','Calvin Klein','Ellus','Aramis','Ogochi','John John','King&Joe','Democrata'];
const SEED=[
 {id:'regata-ellus',n:'Regata Cotton Fine',m:'Ellus',c:'Regatas',p:189.9,img:'img/regata-ellus.jpg',pos:'50% 30%',g:'l',e:{P:1,M:3,G:2,GG:0},novo:1},
 {id:'polo-ellus',n:'Polo Piquet Alto Verão',m:'Ellus',c:'Polos',p:299.9,img:'img/polo-ellus.jpg',pos:'60% 60%',g:'l',e:{P:2,M:4,G:3,GG:1}},
 {id:'camiseta-kingjoe',n:'Camiseta Flex Essencial',m:'King&Joe',c:'Camisetas',p:149.9,img:'img/camiseta-kingjoe.jpg',pos:'35% 50%',g:'l',e:{P:3,M:5,G:4,GG:2}},
 {id:'polos-ogochi',n:'Combo 3 Polos',m:'Ogochi',c:'Polos',p:349.9,img:'img/polos-ogochi.jpg',pos:'30% 50%',g:'l',e:{P:0,M:2,G:2,GG:1}},
 {id:'short-linho-kingjoe',n:'Short Linho Blend',m:'King&Joe',c:'Shorts',p:229.9,img:'img/short-linho-kingjoe.jpg',pos:'40% 50%',g:'n',e:{38:1,40:3,42:2,44:0,46:1}},
 {id:'short-ogochi',n:'Short Listrado Verão',m:'Ogochi',c:'Shorts',p:249.9,img:'img/short-ogochi.jpg',pos:'40% 50%',g:'n',e:{38:0,40:2,42:3,44:1,46:0}},
 {id:'gola-portuguesa-ck',n:'Camisa Gola Portuguesa',m:'Calvin Klein',c:'Camisetas',p:279.9,img:'img/gola-portuguesa-ck.jpg',pos:'50% 40%',g:'l',e:{P:1,M:2,G:0,GG:1}},
 {id:'henley-ck',n:'Camiseta Henley Off-White',m:'Calvin Klein',c:'Camisetas',p:259.9,img:'img/henley-ck.jpg',pos:'50% 15%',g:'l',e:{P:0,M:1,G:0,GG:0}}
];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
let P=ls.get(KEY,null)||structuredClone(SEED);
let bag=ls.get(BAGK,[]);
let fc='Todas', fs=ls.get(SZK,'');
const tot=p=>Object.values(p.e).reduce((a,b)=>a+(+b||0),0);
const save=()=>{if(!ls.set(KEY,P))toast('Sem espaço neste aparelho para salvar')};
let tt;function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2200)}

/* abertura */
const intro=$('#intro');
const seen=(()=>{try{return sessionStorage.getItem('vs_intro')}catch(e){return null}})();
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function openUp(){if(intro.classList.contains('up'))return;intro.classList.add('up');try{sessionStorage.setItem('vs_intro','1')}catch(e){}setTimeout(()=>intro.classList.add('gone'),950)}
if(seen||location.hash==='#painel')intro.classList.add('gone');else{intro.addEventListener('click',openUp);setTimeout(openUp,rm?600:2600)}

/* marcas */
$('#mq').innerHTML=BRANDS.map(b=>`<span>${esc(b)}</span>`).join('');

/* filtros */
function filters(){
  const cats=['Todas',...CATS.filter(c=>P.some(p=>p.c===c&&!p.h))];
  $('#fCat').innerHTML=cats.map(c=>`<button class="ch" aria-pressed="${c===fc}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  const sz=['P','M','G','GG','38','40','42','44','46'];
  $('#fSz').innerHTML='<span>Meu tamanho</span>'+sz.map(s=>`<button class="ch sz" aria-pressed="${s===fs}" data-s="${s}">${s}</button>`).join('');
}
$('#fCat').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;fc=b.dataset.c;filters();grid()});
$('#fSz').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;fs=fs===b.dataset.s?'':b.dataset.s;ls.set(SZK,fs);filters();grid()});

function grid(){
  const list=P.filter(p=>!p.h&&(fc==='Todas'||p.c===fc)&&(!fs||(+p.e[fs]||0)>0));
  $('#cnt').textContent=list.length+(list.length===1?' peça':' peças')+(fs?` no ${fs}`:'');
  if(!list.length){$('#grid').innerHTML=`<div class="empty">Nenhuma peça ${fs?'no tamanho '+esc(fs)+' ':''}neste filtro agora.<br><button class="btn" id="clr">Ver todas as peças</button></div>`;return}
  $('#grid').innerHTML=list.map(p=>{
    const t=tot(p),last=t>0&&t<=2;
    const bd=t===0?'<span class="badge no">Esgotado</span>':last?'<span class="badge">Últimas peças</span>':p.novo?'<span class="badge">Chegou agora</span>':'';
    return `<button class="card" data-id="${esc(p.id)}" aria-label="${esc(p.n)}, ${esc(p.m)}, ${brl(p.p)}">
      <div class="ph"><img src="${esc(p.img)}" alt="" loading="lazy" style="object-position:${esc(p.pos||'50% 50%')}">${bd}</div>
      <span class="mk">${esc(p.m)}</span><span class="nm">${esc(p.n)}</span>
      <span class="pr"><b>${brl(p.p)}</b><small>ou 3x de ${brl(p.p/3)}</small></span>
      <span class="szs">${GR[p.g].map(s=>`<i class="${(+p.e[s]||0)>0?(s===fs?'hit':''):'out'}">${s}</i>`).join('')}</span>
    </button>`}).join('');
}
$('#grid').addEventListener('click',e=>{if(e.target.id==='clr'){fc='Todas';fs='';ls.set(SZK,'');filters();grid();return}const c=e.target.closest('.card');if(c)openP(c.dataset.id)});

/* gaveta */
let lastF=null;
function openD(){lastF=document.activeElement;$('#scr').classList.add('on');$('#dr').classList.add('on');setTimeout(()=>$('#drX').focus(),50)}
function closeD(){$('#scr').classList.remove('on');$('#dr').classList.remove('on');lastF?.focus?.()}
$('#scr').onclick=closeD;$('#drX').onclick=closeD;
addEventListener('keydown',e=>{if(e.key==='Escape')closeD()});

let selS='';
function openP(id){
  const p=P.find(x=>x.id===id);if(!p)return;selS=fs&&(+p.e[fs]||0)>0?fs:'';
  $('#drT').textContent=p.m;
  const draw=()=>{
    $('#drB').innerHTML=`<div class="pv"><div class="ph"><img src="${esc(p.img)}" alt="${esc(p.n)}" style="object-position:${esc(p.pos||'50% 50%')}"></div>
    <span class="mk">${esc(p.m)}</span><h2>${esc(p.n)}</h2>
    <div class="pr"><b>${brl(p.p)}</b><small>ou 3x de ${brl(p.p/3)} sem juros</small></div>
    <div class="pk" role="group" aria-label="Tamanho">${GR[p.g].map(s=>{const q=+p.e[s]||0;return `<button data-s="${s}" class="${q?'':'out'}" aria-pressed="${s===selS}">${s}<small>${q===0?'esgotado':q===1?'última':q+' un.'}</small></button>`}).join('')}</div>
    <p class="msg" id="pm">${selS?'Tamanho '+esc(selS)+' selecionado.':'Escolha o tamanho.'}</p></div>`;
    const q=selS?+p.e[selS]||0:1;
    $('#drF').innerHTML=selS&&q===0?`<a class="btn full" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(`Olá! Quando chegar ${p.n} (${p.m}) no tamanho ${selS}, me avisa? Vi no site.`)}">Avise-me quando chegar no ${esc(selS)}</a>`:`<button class="btn pri full" id="add">Colocar na sacola</button>`;
  };
  draw();
  $('#drB').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;selS=b.dataset.s;draw()};
  $('#drF').onclick=e=>{if(e.target.id!=='add')return;if(!selS){$('#pm').textContent='Escolha um tamanho antes.';return}
    const have=bag.filter(b=>b.id===p.id&&b.s===selS).reduce((a,b)=>a+b.q,0);
    if(have>=(+p.e[selS]||0)){$('#pm').textContent='Você já pegou todas as unidades desse tamanho.';return}
    const ex=bag.find(b=>b.id===p.id&&b.s===selS);ex?ex.q++:bag.push({id:p.id,s:selS,q:1});ls.set(BAGK,bag);bagN();toast('Na sacola: '+p.n+' '+selS);closeD()};
  openD();
}
function bagN(){bag=bag.filter(b=>P.some(p=>p.id===b.id));$('#bagN').textContent=bag.reduce((a,b)=>a+b.q,0)}
function openBag(){
  $('#drT').textContent='Sacola';
  const draw=()=>{
    if(!bag.length){$('#drB').innerHTML='<p class="msg" style="padding:30px 0;text-align:center">Sua sacola está vazia.</p>';$('#drF').innerHTML='<button class="btn full" id="ver">Ver peças</button>';return}
    let t=0;
    $('#drB').innerHTML=bag.map((b,i)=>{const p=P.find(x=>x.id===b.id);t+=p.p*b.q;return `<div class="it"><img src="${esc(p.img)}" alt="" style="object-position:${esc(p.pos||'50% 50%')}"><div><span class="mk">${esc(p.m)}</span><div class="nm">${esc(p.n)}</div><small style="color:var(--mut)">Tamanho ${esc(b.s)} · ${brl(p.p)}</small></div><div class="q"><button data-i="${i}" data-d="-1" aria-label="Tirar uma">−</button><b>${b.q}</b><button data-i="${i}" data-d="1" aria-label="Pôr mais uma">+</button></div></div>`}).join('');
    const msg='Olá, Versátil! Quero fazer este pedido pelo site:\n'+bag.map(b=>{const p=P.find(x=>x.id===b.id);return `• ${b.q}x ${p.n} (${p.m}), tamanho ${b.s}: ${brl(p.p*b.q)}`}).join('\n')+`\nTotal: ${brl(t)}\nComo fica o pagamento e a entrega?`;
    $('#drF').innerHTML=`<div class="tot"><span>Total</span><b>${brl(t)}</b></div><a class="btn pri full" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(msg)}">Finalizar pelo WhatsApp</a>`;
  };
  draw();
  $('#drB').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const it=bag[+b.dataset.i];const p=P.find(x=>x.id===it.id);it.q+=+b.dataset.d;
    if(it.q>(+p.e[it.s]||0)){it.q--;toast('Só temos '+(+p.e[it.s]||0)+' no '+it.s)}
    if(it.q<1)bag.splice(+b.dataset.i,1);ls.set(BAGK,bag);bagN();draw()};
  $('#drF').onclick=e=>{if(e.target.id==='ver')closeD()};
  openD();
}
$('#bagBtn').onclick=openBag;

/* painel */
let pq='';
function painel(){
  $('#kP').textContent=P.filter(p=>!p.h).length;
  $('#kU').textContent=P.reduce((a,p)=>a+tot(p),0);
  $('#kE').textContent=P.reduce((a,p)=>a+GR[p.g].filter(s=>!(+p.e[s]>0)).length,0);
  $('#marcas').innerHTML=[...new Set(BRANDS)].map(b=>`<option value="${esc(b)}">`).join('');
  const list=P.filter(p=>!pq||(p.n+' '+p.m).toLowerCase().includes(pq));
  $('#pl').innerHTML=list.length?list.map(p=>`<div class="pc${p.h?' hid':''}" data-id="${esc(p.id)}">
    <img src="${esc(p.img)}" alt="" style="object-position:${esc(p.pos||'50% 50%')}">
    <div><span class="mk">${esc(p.m)}</span><div class="nm">${esc(p.n)}</div>
      <div class="prc"><label for="pr-${esc(p.id)}">Preço R$</label><input id="pr-${esc(p.id)}" data-pr inputmode="decimal" value="${p.p.toFixed(2).replace('.',',')}"></div></div>
    <div class="stk">${GR[p.g].map(s=>{const q=+p.e[s]||0;return `<div class="st${q?'':' z'}"><button data-s="${s}" data-d="-1" aria-label="Menos uma no ${s}">−</button><span>${s}<b>${q}</b></span><button data-s="${s}" data-d="1" aria-label="Mais uma no ${s}">+</button></div>`}).join('')}</div>
    <div class="pa"><button class="sm" data-a="hide">${p.h?'Mostrar na loja':'Esconder da loja'}</button><button class="sm" data-a="zero">Esgotar tudo</button><button class="sm dg" data-a="del">Apagar</button></div>
  </div>`).join(''):'<p class="msg">Nenhuma peça com esse nome.</p>';
}
function refresh(){save();filters();grid();bagN();painel()}
$('#q').oninput=e=>{pq=e.target.value.trim().toLowerCase();painel()};
$('#pl').addEventListener('click',e=>{
  const c=e.target.closest('.pc');if(!c)return;const p=P.find(x=>x.id===c.dataset.id);
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.s){p.e[b.dataset.s]=Math.max(0,(+p.e[b.dataset.s]||0)+ +b.dataset.d);refresh();return}
  const a=b.dataset.a;
  if(a==='hide'){p.h=!p.h;toast(p.h?'Escondida da loja':'De volta na loja')}
  if(a==='zero'){for(const s in p.e)p.e[s]=0;toast('Marcada como esgotada')}
  if(a==='del'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque de novo para apagar';setTimeout(()=>{if(b.isConnected){b.dataset.ok='';b.textContent='Apagar'}},3000);return}P=P.filter(x=>x!==p);toast('Peça apagada')}
  refresh();
});
$('#pl').addEventListener('change',e=>{if(!e.target.matches('[data-pr]'))return;const p=P.find(x=>x.id===e.target.closest('.pc').dataset.id);const v=parseFloat(e.target.value.replace(/\./g,'').replace(',','.'));if(!(v>0)){e.target.value=p.p.toFixed(2).replace('.',',');toast('Preço inválido');return}p.p=Math.round(v*100)/100;refresh();toast('Preço atualizado')});
$('#nCat').innerHTML=CATS.map(c=>`<option>${c}</option>`).join('');
$('#novaBtn').onclick=()=>{$('#nf').classList.add('on');$('#nNome').focus()};
$('#nCancel').onclick=()=>{$('#nf').reset();$('#nf').classList.remove('on')};
function shrink(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const s=Math.min(1,560/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ok(cv.toDataURL('image/jpeg',.78))};im.src=r.result};r.readAsDataURL(file)})}
$('#nf').addEventListener('submit',async e=>{
  e.preventDefault();
  const preco=parseFloat($('#nPreco').value.replace(/\./g,'').replace(',','.'));
  if(!(preco>0)){toast('Confira o preço');return}
  const f=$('#nFoto').files[0];let img='';
  if(f){if(!f.type.startsWith('image/')){toast('Escolha uma imagem');return}try{img=await shrink(f)}catch(err){toast('Não consegui ler a foto');return}}
  if(!img){toast('Coloque uma foto da peça');return}
  const g=$('#nGrade').value,e2={};GR[g].forEach(s=>e2[s]=1);
  P.unshift({id:'p'+Date.now(),n:$('#nNome').value.trim().slice(0,60),m:$('#nMarca').value.trim().slice(0,30),c:$('#nCat').value,p:Math.round(preco*100)/100,img,g,e:e2,novo:1});
  $('#nf').reset();$('#nf').classList.remove('on');refresh();toast('Peça publicada na loja');
});
$('#reset').onclick=e=>{const b=e.target;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque de novo para voltar ao exemplo';setTimeout(()=>{b.dataset.ok='';b.textContent='Voltar ao exemplo'},3000);return}P=structuredClone(SEED);bag=[];ls.set(BAGK,bag);b.dataset.ok='';b.textContent='Voltar ao exemplo';refresh();toast('Exemplo restaurado')};

function route(){const adm=location.hash==='#painel';document.body.classList.toggle('adm',adm);if(adm){intro.classList.add('gone');painel();scrollTo(0,0)}}
addEventListener('hashchange',route);
filters();grid();bagN();route();
}
