const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const prayerNames={Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"};
const DEFAULT_COORDS={lat:15.64453,lon:32.47773};
const savedMethod=Number(localStorage.getItem('prayerMethod')||4);
let coords={...DEFAULT_COORDS},usingDefaultLocation=true,prayerTimes={},nextPrayerTimer=null,qibla=0,calcMethod=[2,3,4,5].includes(savedMethod)?savedMethod:4;
const CACHE_KEY="rafiq-muslim-data-v2";
const adhkar={
morning:[["أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.","مرة واحدة"],["اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.","مرة واحدة"],["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","100 مرة"],["قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ.","3 مرات"]],
evening:[["أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.","مرة واحدة"],["اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ.","مرة واحدة"],["أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.","3 مرات"]],
sleep:[["بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.","مرة واحدة"],["اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.","3 مرات"],["سُبْحَانَ اللَّهِ","33 مرة"],["الْحَمْدُ لِلَّهِ","33 مرة"],["اللَّهُ أَكْبَرُ","34 مرة"]],
dua:[["رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.","البقرة: 201"],["رَبِّ زِدْنِي عِلْمًا.","طه: 114"],["اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.","دعاء نبوي"]]};
function showPage(id){const page=document.getElementById(id);if(!page)return;$$('.app-page').forEach(p=>p.classList.toggle('active',p.id===id));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.go===id));window.scrollTo({top:0,behavior:'instant'});history.replaceState(null,'','#'+id)}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.go)));
function showDhikr(k){$('#dhikrList').innerHTML=adhkar[k].map(x=>'<article class="dhikr-card"><p>'+x[0]+'</p><small class="muted">'+x[1]+'</small></article>').join('')}
$$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');showDhikr(b.dataset.kind)});showDhikr('morning');

const dhikrOptions={
 subhan:{text:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',target:100},
 subhanallah:{text:'سُبْحَانَ اللَّهِ',target:33},
 hamd:{text:'الْحَمْدُ لِلَّهِ',target:33},
 akbar:{text:'اللَّهُ أَكْبَرُ',target:34},
 tahlil:{text:'لَا إِلَهَ إِلَّا اللَّهُ',target:100},
 istighfar:{text:'أَسْتَغْفِرُ اللَّهَ',target:100},
 hawqala:{text:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',target:100}
};
let tasbihState={};
try{tasbihState=JSON.parse(localStorage.getItem('tasbihState')||'{}')||{}}catch(e){tasbihState={}}
let activeDhikr='subhan';
const dhikrSelect=$('#dhikrSelect'),targetInput=$('#dhikrTarget'),customInput=$('#customDhikrText');
function targetValue(){const n=Number(targetInput.value);return Number.isFinite(n)&&n>=1?Math.min(100000,Math.floor(n)):100}
function dhikrText(){return activeDhikr==='custom'?(customInput.value.trim()||'اكتب الذكر المخصص'):dhikrOptions[activeDhikr].text}
function dhikrState(){return tasbihState[activeDhikr]||(tasbihState[activeDhikr]={count:0,target:targetValue()})}
function saveTasbih(){try{localStorage.setItem('tasbihState',JSON.stringify(tasbihState))}catch(e){console.warn('تعذر حفظ التسبيح',e)}}
function renderTasbih(){
 const target=targetValue(),state=dhikrState(),count=Math.max(0,Number(state.count)||0),done=count>=target;
 $('#currentDhikr').textContent=dhikrText();
 $('#counter').textContent=count.toLocaleString('ar');
 $('#targetDisplay').textContent=target.toLocaleString('ar');
 $('#tasbihProgress').style.setProperty('--progress',Math.min(100,count/target*100)+'%');
 $('#progressCaption').textContent=done?'أحسنت! أتممت وردك.':'المتبقي '+Math.max(0,target-count).toLocaleString('ar')+' مرة';
 $('#tasbihComplete').classList.toggle('hidden',!done);
 $('#countBtn').textContent=done?'ابدأ من جديد':'اضغط للتسبيح';
 $('.target-presets button').forEach(b=>b.classList.toggle('selected',Number(b.dataset.target)===target));
}
function selectDhikr(){
 activeDhikr=dhikrSelect.value||'subhan';
 $('#customDhikrFields').classList.toggle('hidden',activeDhikr!=='custom');
 const saved=tasbihState[activeDhikr];
 const defaultTarget=activeDhikr==='custom'?100:dhikrOptions[activeDhikr].target;
 targetInput.value=saved?.target||defaultTarget;
 if(!saved)tasbihState[activeDhikr]={count:0,target:defaultTarget};
 renderTasbih();
}
dhikrSelect.addEventListener('change',selectDhikr);
customInput.addEventListener('input',renderTasbih);
targetInput.addEventListener('input',()=>{
 const state=dhikrState();state.target=targetValue();saveTasbih();renderTasbih();
});
$('.target-presets').addEventListener('click',e=>{
 const b=e.target.closest('button[data-target]');if(!b)return;
 targetInput.value=b.dataset.target;const state=dhikrState();state.target=Number(b.dataset.target);saveTasbih();renderTasbih();
});
$('#countBtn').addEventListener('click',()=>{
 const state=dhikrState(),target=targetValue();
 if(state.count>=target)state.count=0;
 else state.count=(Number(state.count)||0)+1;
 state.target=target;saveTasbih();renderTasbih();
 if(navigator.vibrate)navigator.vibrate(18);
});
$('#undoBtn').addEventListener('click',()=>{
 const state=dhikrState();state.count=Math.max(0,(Number(state.count)||0)-1);saveTasbih();renderTasbih();
});
$('#resetBtn').addEventListener('click',()=>{
 const state=dhikrState();state.count=0;state.target=targetValue();saveTasbih();renderTasbih();
});
selectDhikr();
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('theme',document.body.classList.contains('dark')?'dark':'light');$('#themeBtn').textContent=document.body.classList.contains('dark')?'☀':'☾'};
if(localStorage.getItem('theme')==='dark'){$('body').classList.add('dark');$('#themeBtn').textContent='☀'}
function fmt(t){return String(t||'--:--').replace(/\s*\([^)]*\)/g,'')}
async function fetchJSON(url){const r=await fetch(url,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(j.code&&j.code!==200)throw new Error(j.status||'API error');return j}
function saveApiCache(key,data){try{const old=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}');old[key]={savedAt:Date.now(),data};localStorage.setItem(CACHE_KEY,JSON.stringify(old))}catch(e){}}
function readApiCache(key,maxAge=7*864e5){try{const item=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')[key];return item&&Date.now()-item.savedAt<maxAge?item.data:null}catch(e){return null}}
async function loadPrayer(){
 $('#prayerGrid').innerHTML='<div class="loading">يتم تحميل المواقيت…</div>';
 const cacheKey='prayer-'+coords.lat.toFixed(3)+'-'+coords.lon.toFixed(3)+'-m'+calcMethod+'-'+new Date().toDateString();
 try{
 const j=await fetchJSON('https://api.aladhan.com/v1/timings?latitude='+encodeURIComponent(coords.lat)+'&longitude='+encodeURIComponent(coords.lon)+'&method='+calcMethod);
 if(!j.data?.timings||!j.data?.date?.hijri)throw new Error('بيانات المواقيت غير مكتملة');
 saveApiCache(cacheKey,j.data);renderPrayer(j.data);
 }catch(e){const cached=readApiCache(cacheKey);if(cached){renderPrayer(cached);$('#prayerHint').textContent='تعذّر الاتصال؛ نعرض آخر مواقيت محفوظة.'}else{$('#prayerGrid').innerHTML='<div class="loading">تعذّر تحميل المواقيت. تحقق من الإنترنت أو حدّث الموقع.</div>';$('#nextCountdown').textContent='المواقيت غير متاحة حالياً';$('#homeNextCountdown').textContent='المواقيت غير متاحة حالياً'}}
}
function renderPrayer(data){
 prayerTimes=data.timings;const d=data.date.hijri;$('#hijriDate').textContent=d.day+' '+d.month.ar+' '+d.year+' هـ';$('#gregDate').textContent=data.date.readable;
 $('#prayerGrid').innerHTML=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>'<div class="prayer-tile"><span>'+prayerNames[k]+'</span><b>'+fmt(prayerTimes[k])+'</b></div>').join('');
 $('#locationName').textContent=usingDefaultLocation?'أم درمان، السودان (افتراضي)':'موقعك الحالي';updateNext();
 if(nextPrayerTimer)clearInterval(nextPrayerTimer);nextPrayerTimer=setInterval(updateNext,30000);
}
function updateNext(){if(!prayerTimes.Fajr)return;const now=new Date(),keys=['Fajr','Dhuhr','Asr','Maghrib','Isha'];let next=null,when=null;for(const k of keys){const [h,m]=fmt(prayerTimes[k]).split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);if(d>now){next=k;when=d;break}}
 if(!next){next='Fajr';when=new Date();when.setDate(when.getDate()+1);const [h,m]=fmt(prayerTimes.Fajr).split(':').map(Number);when.setHours(h,m,0,0)}
 const ms=Math.max(0,when-now),hh=Math.floor(ms/36e5),mm=Math.floor(ms%36e5/6e4),label='متبقي '+hh+' ساعة و'+mm+' دقيقة';
 $('#nextName').textContent=prayerNames[next];$('#nextCountdown').textContent=label;$('#homeNextName').textContent=prayerNames[next];$('#homeNextCountdown').textContent=label;
}
function useDefault(){coords={...DEFAULT_COORDS};usingDefaultLocation=true;loadPrayer();calcQibla()}
function requestLocation(onSuccess){if(!navigator.geolocation){$('#locationName').textContent='الموقع غير مدعوم؛ أم درمان مستخدمة';return}navigator.geolocation.getCurrentPosition(p=>{coords={lat:p.coords.latitude,lon:p.coords.longitude};usingDefaultLocation=false;onSuccess()},()=>{$('#locationName').textContent='تعذّر تحديد الموقع؛ أم درمان مستخدمة';useDefault()}, {enableHighAccuracy:true,timeout:12000,maximumAge:300000})}
$('#refreshPrayer').onclick=()=>requestLocation(()=>{loadPrayer();calcQibla()});
$('#useDefaultLocation').onclick=useDefault;
$('#calcMethod').value=String(calcMethod);
$('#calcMethod').addEventListener('change',()=>{calcMethod=Number($('#calcMethod').value);localStorage.setItem('prayerMethod',String(calcMethod));loadPrayer()});

let quranSurahData=[];
async function loadSurahs(){
 const cached=readApiCache('surahs',30*864e5);
 if(cached){quranSurahData=cached;renderSurahs(cached)}
 try{
  const j=await fetchJSON('https://api.alquran.cloud/v1/surah');
  if(!Array.isArray(j.data))throw new Error('قائمة السور غير صالحة');
  quranSurahData=j.data;saveApiCache('surahs',j.data);renderSurahs(j.data);
 }catch(e){if(!cached)$('#surahList').innerHTML='<div class="quran-error">تعذّر تحميل قائمة السور. افحص الاتصال ثم اضغط إعادة المحاولة.</div><button id="retrySurahs" type="button" class="secondary-btn">إعادة المحاولة</button>'}
}
function renderSurahs(data){
 $('#surahList').innerHTML=data.map(s=>'<button type="button" class="surah" data-surah="'+s.number+'"><span class="surah-num">'+String(s.number).padStart(3,'0')+'</span><span class="surah-info"><b>'+s.name+'</b><small>'+(s.revelationType==='Meccan'?'مكية':'مدنية')+' · '+s.numberOfAyahs+' آية</small></span><span class="surah-open">‹</span></button>').join('');
 $$('.surah').forEach(b=>b.addEventListener('click',()=>openSurah(Number(b.dataset.surah))));
}
$('#surahList').addEventListener('click',e=>{if(e.target.closest('#retrySurahs'))loadSurahs()});
$('#surahSearch').addEventListener('input',()=>{
 const term=$('#surahSearch').value.trim().toLocaleLowerCase('ar');
 $$('.surah').forEach(b=>b.hidden=!b.querySelector('.surah-info b').textContent.toLocaleLowerCase('ar').includes(term));
});
function showQuranReader(){
 $('#quranBrowse').classList.add('hidden');$('#reader').classList.remove('hidden');
}
async function openSurah(n){
 showQuranReader();
 $('#readerTitle').textContent='تحميل السورة…';$('#readerMeta').textContent='';
 $('#ayahs').innerHTML='<div class="loading">جاري تحميل الآيات…</div>';
 const cached=readApiCache('surah-'+n,30*864e5);
 if(cached)renderSurah(cached);
 try{
  const j=await fetchJSON('https://api.alquran.cloud/v1/surah/'+n);
  if(!j.data||!Array.isArray(j.data.ayahs))throw new Error('بيانات السورة غير مكتملة');
  saveApiCache('surah-'+n,j.data);renderSurah(j.data);
 }catch(e){if(!cached)$('#ayahs').innerHTML='<div class="quran-error">تعذّر تحميل الآيات. تحقق من الإنترنت ثم حاول مجدداً.</div>'}
}
function renderSurah(data){
 $('#readerTitle').textContent=data.name;
 $('#readerMeta').textContent=(data.revelationType==='Meccan'?'مكية':'مدنية')+' · '+data.numberOfAyahs+' آية';
 $('#ayahs').innerHTML=data.ayahs.map(a=>'<span class="ayah" data-ayah="'+a.numberInSurah+'">'+a.text+' <span class="ayah-num">۞ '+a.numberInSurah+'</span></span>').join(' ');
 localStorage.setItem('lastSurah',String(data.number));$('#readerTitle').dataset.number=String(data.number);
 localStorage.setItem('lastAyah','1');
}
$('#closeReader').addEventListener('click',()=>{
 $('#reader').classList.add('hidden');$('#quranBrowse').classList.remove('hidden');
});
$('#ayahs').addEventListener('click',e=>{
 const ayah=e.target.closest('.ayah');if(!ayah)return;
 localStorage.setItem('lastSurah',String($('#readerTitle').dataset.number||localStorage.getItem('lastSurah')||1));
 localStorage.setItem('lastAyah',ayah.dataset.ayah);
 $$('.ayah').forEach(a=>a.classList.remove('ayah-selected'));ayah.classList.add('ayah-selected');
});
$('#bookmarkAyah').addEventListener('click',()=>{
 const n=localStorage.getItem('lastSurah'),a=localStorage.getItem('lastAyah')||'1';
 if(!n){alert('افتح سورة أولاً لحفظ موضع القراءة.');return}
 localStorage.setItem('quranBookmark',JSON.stringify({surah:Number(n),ayah:Number(a)}));
 $('#bookmarkAyah').textContent='✓ تم حفظ الموضع';
});
$('#resumeReading').addEventListener('click',()=>{
 let mark=null;try{mark=JSON.parse(localStorage.getItem('quranBookmark')||'null')}catch(e){}
 const n=mark?.surah||Number(localStorage.getItem('lastSurah')||0);
 if(!n){alert('لم تحفظ موضع قراءة بعد.');return}
 openSurah(n).then(()=>{
  const a=mark?.ayah||Number(localStorage.getItem('lastAyah')||1);
  setTimeout(()=>{const el=$('.ayah[data-ayah="'+a+'"]');if(el){el.classList.add('ayah-selected');el.scrollIntoView({behavior:'smooth',block:'center'})}},300);
 });
});
function calcQibla(){const lat=coords.lat*Math.PI/180,lon=coords.lon*Math.PI/180,kLat=21.4225*Math.PI/180,kLon=39.8262*Math.PI/180;const y=Math.sin(kLon-lon),x=Math.cos(lat)*Math.tan(kLat)-Math.sin(lat)*Math.cos(kLon-lon);qibla=(Math.atan2(y,x)*180/Math.PI+360)%360;$('#qiblaDegree').textContent=Math.round(qibla)+'° من الشمال';$('#qiblaStatus').textContent=usingDefaultLocation?'الاتجاه محسوب من مركز أم درمان تقريبياً. حدّث الموقع لنتيجة أدق.':'الاتجاه محسوب من موقعك الحالي؛ السهم لا يستخدم بوصلة الهاتف.';$('#needle').style.transform='rotate('+qibla+'deg)'}
$('#findQibla').onclick=()=>requestLocation(()=>{calcQibla();$('#qiblaStatus').textContent='تم تحديث الاتجاه من موقعك. السهم محسوب نسبةً للشمال الجغرافي.'});
$('#themeBtn').setAttribute('type','button');
const hash=location.hash.replace('#','');if(['home','prayer','quran','adhkar','tasbih','qibla'].includes(hash))showPage(hash);
$('#todayLabel').textContent=new Intl.DateTimeFormat('ar',{weekday:'long',day:'numeric',month:'short'}).format(new Date());
useDefault();loadSurahs();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(err=>console.warn('SW registration failed',err)));