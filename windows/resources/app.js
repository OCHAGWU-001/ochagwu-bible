const V=[
["Philippians 4:13","I can do all things through Christ which strengtheneth me.","strength courage anxious tired"],
["Psalm 23:1","The LORD is my shepherd; I shall not want.","peace anxious fear comfort"],
["Isaiah 41:10","Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee.","fear anxious strength lonely"],
["Jeremiah 29:11","For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.","hope future anxious lost"],
["Psalm 46:1","God is our refuge and strength, a very present help in trouble.","trouble fear strength sad"],
["John 14:27","Peace I leave with you, my peace I give unto you: let not your heart be troubled, neither let it be afraid.","peace anxious fear"],
["Romans 8:28","And we know that all things work together for good to them that love God.","hope sad trouble grateful"],
["Psalm 118:24","This is the day which the LORD hath made; we will rejoice and be glad in it.","joy grateful happy morning"],
["Lamentations 3:22-23","It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.","morning hope grateful tired"],
["Matthew 11:28","Come unto me, all ye that labour and are heavy laden, and I will give you rest.","tired rest burden sad"],
["Joshua 1:9","Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee.","courage fear strength"],
["Psalm 34:18","The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.","sad broken lonely grief"],
["1 Corinthians 13:4","Charity suffereth long, and is kind; charity envieth not.","love kind"],
["Proverbs 3:5","Trust in the LORD with all thine heart; and lean not unto thine own understanding.","trust anxious lost"],
["Psalm 121:1-2","I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD.","help hope strength"],
["Genesis 1:1","In the beginning God created the heaven and the earth.","beginning creation"],
["John 3:16","For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.","love hope"],
["Psalm 91:1","He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.","protection fear peace"],
["Isaiah 40:31","But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.","tired strength hope"],
["Philippians 4:6-7","Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.","anxious prayer peace grateful"],
["Psalm 19:1","The heavens declare the glory of God; and the firmament sheweth his handywork.","joy grateful creation"],
["John 11:35","Jesus wept.","sad grief comfort"],
["Matthew 1:21","And she shall bring forth a son, and thou shalt call his name JESUS: for he shall save his people from their sins.","jesus hope love"],
["Acts 4:12","Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved.","jesus salvation hope"],
["Romans 15:13","Now the God of hope fill you with all joy and peace in believing.","joy peace hope happy"]];
let current=V[new Date().getDate()%V.length];
const $=id=>document.getElementById(id);
const h=new Date().getHours();
$('greeting').textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+' · '+new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
$('daily').textContent='“'+current[1]+'”';
$('dailyRef').textContent=current[0]+'  ·  KJV';
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));
document.querySelectorAll('.bottomnav button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));window.scrollTo({top:0,behavior:'smooth'})}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function card(v){return `<div class="verse"><div class="vref">${v[0]}</div><p class="vtext">“${v[1]}”</p>
<div class="vacts"><button onclick='speak(${JSON.stringify(v)})'>▶ Listen</button>
<button onclick='fav(${JSON.stringify(v)})'>♡ Save</button>
<button onclick='shareVerse(${JSON.stringify(v)})'>Share</button></div></div>`}
const moods=[['Anxious','anxious'],['Sad','sad'],['Tired','tired'],['Afraid','fear'],['Grateful','grateful'],['Joyful','joy'],['Need strength','strength'],['Need peace','peace']];
moods.forEach(([label,key])=>{const b=document.createElement('button');b.textContent=label;
b.onclick=()=>{$('feel').value=label;comfort(key)};$('moods').append(b)});
function comfort(key){const t=(key||$('feel').value).toLowerCase();
const v=V.find(x=>x[2].split(' ').some(w=>t.includes(w)))||V[Math.floor(Math.random()*V.length)];
current=v;$('comfort').innerHTML=card(v)}
const topics=['Peace','Love','Strength','Hope','Psalm','Prayer','Joy'];
topics.forEach(t=>{const b=document.createElement('button');b.textContent=t;
b.onclick=()=>{$('q').value=t;search()};$('topics').append(b)});
function search(){const t=$('q').value.toLowerCase().trim();
const list=t?V.filter(v=>(v[0]+' '+v[1]+' '+v[2]).toLowerCase().includes(t)):V;
$('results').innerHTML=list.length?list.map(card).join(''):'<p class="empty">No verse found — try peace, love or strength.</p>'}
$('q').oninput=search;search();
let audioPlayer=null;
function enterApp(){$('welcome').style.display='none'}
function speak(v){const i=V.findIndex(x=>x[0]===v[0]&&x[1]===v[1]);if(i<0){toast('Audio for this verse is not available');return}
const gender=$('voice').value==='female'?'female':'male';
if(audioPlayer){audioPlayer.pause();audioPlayer.currentTime=0}
audioPlayer=new Audio('audio/'+gender+'-'+i+'.mp3');
audioPlayer.play().then(()=>toast('Reading aloud…')).catch(()=>toast('Voice could not start — check device volume'))}
function fav(v){const f=JSON.parse(localStorage.favs||'[]');
if(!f.find(x=>x[0]===v[0])){f.push(v);localStorage.favs=JSON.stringify(f);toast('Saved to your verses')}
else toast('Already saved');renderFavs()}
function renderFavs(){const f=JSON.parse(localStorage.favs||'[]');
$('favs').innerHTML=f.length?f.map(card).join(''):'<p class="empty">Nothing saved yet. Tap ♡ Save on any verse and it will live here.</p>';
$('favPreview').innerHTML=f.length?f.slice(-2).reverse().map(card).join(''):'<p class="empty">Tap ♡ Save on the verse of the day to keep it here.</p>'}
renderFavs();
const PLANS=[['7 Days of Peace','Calm for an anxious heart',7,'linear-gradient(145deg,#0f766e,#2dd4bf)','🕊'],
['7 Days of Strength','Courage for hard days',7,'linear-gradient(145deg,#92400e,#f59e0b)','✦'],
['21 Days of Prayer','Build a daily prayer habit',21,'linear-gradient(145deg,#5b21b6,#a78bfa)','✧'],
['Psalms in 30 Days','Walk through the Psalms',30,'linear-gradient(145deg,#9f1239,#fb7185)','♡'],
['Life of Jesus','The Gospels, day by day',14,'linear-gradient(145deg,#1e40af,#60a5fa)','☀']];
function planHTML(p,i){const done=Math.min(p[2],+localStorage['plan'+i]||0);
return `<div class="plan"><div class="thumb" style="background:${p[3]}">${p[4]}</div>
<div style="flex:1;min-width:0"><h3>${p[0]}</h3><p>${p[1]} · Day ${Math.min(p[2],done+1)} of ${p[2]}</p>
<div class="bar"><i style="width:${done/p[2]*100}%"></i></div></div>
<button class="done" onclick="donePlan(${i})">${done>=p[2]?'Complete ✓':'Done today'}</button></div>`}
function renderPlans(){$('plans').innerHTML=PLANS.map(planHTML).join('');
$('continuePlan').innerHTML=planHTML(PLANS[0],0)}
function donePlan(i){localStorage['plan'+i]=(+localStorage['plan'+i]||0)+1;renderPlans();toast('Well done — see you tomorrow')}
renderPlans();
async function notifyVerse(){if(window.Neutralino){try{await Neutralino.os.showNotification('OCHAGWU Bible — Verse of the Day',current[1]+' — '+current[0])}catch(e){}}
if('Notification' in window){try{await Notification.requestPermission();new Notification('OCHAGWU Bible',{body:current[1]+' — '+current[0]})}catch(e){}}
toast('Daily verse notification sent')}
function shareVerse(v){const text='“'+v[1]+'” — '+v[0]+' · OCHAGWU Bible';
if(navigator.share){navigator.share({title:'OCHAGWU Bible',text}).catch(()=>{})}
else{navigator.clipboard&&navigator.clipboard.writeText(text);toast('Verse copied to share')}}
if(window.Neutralino)Neutralino.init();

// Bible tab: Genesis to Revelation
const BOOKS=['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalm', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'];
$('books').innerHTML=BOOKS.map(b=>{const n=V.filter(v=>v[0].startsWith(b+' ')).length;
return `<button onclick="openBook('${b.replace(/'/g,"\\'")}')">${b}<small>${n?n+' verse'+(n>1?'s':'')+' to read':'Open book'}</small></button>`}).join('');
function openBook(b){const list=V.filter(v=>v[0].startsWith(b+' '));
$('bookVerses').innerHTML=`<section class="card"><h2>${b}</h2>`+(list.length?list.map(card).join(''):'<p class="empty">Verses from '+b+' are being added. Use search above to find a word or verse.</p>')+'</section>';
$('bookVerses').scrollIntoView({behavior:'smooth'})}
function bibleSearch(){const t=$('bibleQ').value.toLowerCase().trim();if(!t){$('bibleResults').innerHTML='';return}
const list=V.filter(v=>(v[0]+' '+v[1]).toLowerCase().includes(t));
$('bibleResults').innerHTML='<section class="card"><h2>Results for “'+$('bibleQ').value+'”</h2>'+(list.length?list.map(card).join(''):'<p class="empty">No verse in the library contains that yet.</p>')+'</section>'}
$('bibleQ').oninput=bibleSearch;
// Custom plans
function getCustom(){try{return JSON.parse(localStorage.customPlans||'[]')}catch(e){return[]}}
function createCustomPlan(){const name=$('cpName').value.trim(),need=$('cpNeed').value.trim(),days=+$('cpDays').value;
if(!name||!need){toast('Give your plan a name and a spiritual need');return}
const list=getCustom();list.push({name,need,days,done:0});localStorage.customPlans=JSON.stringify(list);
$('cpName').value='';$('cpNeed').value='';renderCustom();toast('Your plan is ready — Day 1 starts today')}
function customVerse(p){const words=p.need.toLowerCase().split(/[^a-z]+/).filter(Boolean);
const pool=V.filter(v=>words.some(w=>v[2].includes(w)||v[1].toLowerCase().includes(w)));
const src=pool.length?pool:V;return src[p.done%src.length]}
function renderCustom(){const list=getCustom();
$('customPlans').innerHTML=list.map((p,i)=>{const v=customVerse(p);const complete=p.done>=p.days;
return `<div class="plan" style="margin-top:14px"><div class="thumb" style="background:linear-gradient(145deg,#92400e,#d97706)">✦</div>
<div style="flex:1;min-width:0"><h3>${p.name}</h3><p>${p.need} · Day ${Math.min(p.days,p.done+1)} of ${p.days}</p>
<div class="bar"><i style="width:${p.done/p.days*100}%"></i></div>
<p style="margin-top:10px"><b>${v[0]}</b> — “${v[1]}”</p>
<button class="done" onclick='speak(${JSON.stringify(v)})'>▶ Listen</button>
<button class="del" onclick="deleteCustom(${i})">Delete plan</button></div>
<button class="done" onclick="doneCustom(${i})">${complete?'Complete ✓':'Done today'}</button></div>`}).join('')}
function doneCustom(i){const list=getCustom();if(list[i].done<list[i].days)list[i].done++;
localStorage.customPlans=JSON.stringify(list);renderCustom();toast('Well done — see you tomorrow')}
function deleteCustom(i){const list=getCustom();list.splice(i,1);localStorage.customPlans=JSON.stringify(list);renderCustom()}
renderCustom();
