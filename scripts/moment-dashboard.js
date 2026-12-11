'use strict';
function calculateMoments(events,names,from,through,week,times){
 const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const intervals=new Map(names.map(name=>[name,[]]));
 for(const e of events){if(!intervals.has(e.Wagen)||Number(e.BezetStatus)===0||[5,7].includes(Number(e.MeetingStatus)))continue;const a=+new Date(e.StartLokaal),b=+new Date(e.EindeLokaal);if(b>a)intervals.get(e.Wagen).push([a,b]);}
 const samples=[];
 for(let d=new Date(from+'T12:00:00');dateKey(d)<=through;d.setDate(d.getDate()+1)){
  if(!week.includes(d.getDay()))continue;
  const date=dateKey(d);
  for(const time of times){const at=+new Date(date+'T'+time);const booked=names.filter(name=>intervals.get(name).some(([a,b])=>a<=at&&at<b));samples.push({date,day:d.getDay(),time,booked});}
 }
 return {samples,groups:week.flatMap(day=>times.map(time=>{const rows=samples.filter(s=>s.day===day&&s.time===time),counts=new Map(names.map(name=>[name,rows.filter(s=>s.booked.includes(name)).length])),total=rows.reduce((sum,s)=>sum+s.booked.length,0);return {day,time,occurrences:rows.length,counts,average:rows.length?total/rows.length:null,peak:rows.length?Math.max(...rows.map(s=>s.booked.length)):null};}))};
}
if(typeof module!=='undefined')module.exports={calculateMoments};
if(typeof document!=='undefined')(async()=>{
 const data=window.FLEET_DATA;if(!data)return;
 const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat('nl-BE',{maximumFractionDigits:1}).format(n),days=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
 let settings;try{settings=location.protocol==='http:'?await (await fetch('/api/settings')).json():JSON.parse(localStorage.getItem('zlw-fleet-settings')||'null');}catch{}
 const vehicles=settings?.vehicles||data.Calendars.map(c=>({name:c.Wagen,note:''}));
 const panel=document.querySelector('section.panel'),aside=document.querySelector('aside.panel'),layout=document.querySelector('.layout');
 const overview=document.createElement('div');while(panel.firstChild)overview.append(panel.firstChild);
 const tabs=document.createElement('div');tabs.className='actions';tabs.setAttribute('role','tablist');
 const overviewTab=document.createElement('button'),momentTab=document.createElement('button');overviewTab.textContent='Bezetting';momentTab.textContent='Meetmomenten';
 for(const button of [overviewTab,momentTab])button.setAttribute('role','tab');tabs.append(overviewTab,momentTab);
 const moments=document.createElement('div');moments.hidden=true;
 moments.innerHTML=`<h2>Bezetting op meetmomenten</h2><p class="muted">Kies zelf de wagens, weekdagen en uren voor deze analyse. Een wagen telt eenmaal per meetmoment als hij op dat exacte tijdstip gereserveerd is.</p><div class="filters"><label>Van<input type="date" id="moment-from"></label><label>Tot en met<input type="date" id="moment-through"></label></div><h2>Weekdagen</h2><div class="days" id="moment-days"></div><h2>Meetmomenten</h2><div class="filters" id="moment-times"></div><button id="moment-add">Tijdstip toevoegen</button><h2 style="margin-top:24px">Wagens voor deze analyse</h2><p class="muted">Vink wagens met een specifieke bestemming uit om alleen de algemeen beschikbare wagens te vergelijken.</p><div class="actions"><button id="moment-all">Alles aan</button><button id="moment-none">Alles uit</button></div><div id="moment-vehicles" class="moment-vehicles"></div><h2 style="margin-top:24px">Weergave</h2><div class="actions"><button id="moment-per-car">Per wagen</button><button id="moment-fleet">Wagenpark</button></div><p id="moment-warning" class="notice" hidden role="status"></p><p id="moment-caption" class="muted"></p><div id="moment-output" class="scroll"></div>`;
 panel.append(tabs,overview,moments);
 const vehicleList=$('moment-vehicles'),vehicleActions=vehicleList.previousElementSibling,vehicleHelp=vehicleActions.previousElementSibling,vehicleHeading=vehicleHelp.previousElementSibling;
 const vehiclePicker=document.createElement('details'),vehicleSummary=document.createElement('summary');vehiclePicker.className='vehicle-picker';vehicleSummary.id='moment-vehicle-summary';vehicleSummary.textContent='Wagens kiezen';vehicleHeading.replaceWith(vehiclePicker);vehiclePicker.append(vehicleSummary,vehicleHelp,vehicleActions,vehicleList);
 function tab(show){overview.hidden=show;moments.hidden=!show;aside.hidden=show;layout.style.gridTemplateColumns=show?'1fr':'';overviewTab.setAttribute('aria-selected',String(!show));momentTab.setAttribute('aria-selected',String(show));}
 overviewTab.onclick=()=>tab(false);momentTab.onclick=()=>tab(true);tab(false);
 let saved={};try{saved=JSON.parse(localStorage.getItem('zlw-fleet-moments')||'{}')||{};}catch{}
 $('moment-from').value=saved.from||data.From;
 const end=new Date(data.Until+'T12:00:00');end.setDate(end.getDate()-1);
 $('moment-through').value=saved.through||[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-');
 let mode=saved.mode==='fleet'?'fleet':'car';
 for(const i of [1,2,3,4,5,6,0]){const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.value=i;box.checked=(saved.week||[1,2,3,4,5]).includes(i);box.onchange=render;label.append(box,days[i]);$('moment-days').append(label);}
 for(const v of vehicles){const label=document.createElement('label'),box=document.createElement('input'),text=document.createElement('span');label.className='calendar';box.type='checkbox';box.value=v.name;box.checked=saved.names?saved.names.includes(v.name):true;box.onchange=render;text.textContent=v.name;if(v.note){const note=document.createElement('span');note.className='team-note';note.textContent=v.note;text.append(note);}label.append(box,text);$('moment-vehicles').append(label);}
 function addTime(value){const label=document.createElement('label'),input=document.createElement('input'),remove=document.createElement('button');input.type='time';input.value=value;input.setAttribute('aria-label','Meetmoment');input.onchange=render;remove.textContent='Verwijderen';remove.onclick=()=>{label.remove();render();};label.append(input,remove);$('moment-times').append(label);}
 (saved.times||['10:00','12:00','15:00']).forEach(addTime);
 $('moment-add').onclick=()=>{addTime('');render();};
 for(const [id,value]of [['moment-all',true],['moment-none',false]])$(id).onclick=()=>{for(const box of $('moment-vehicles').querySelectorAll('input'))box.checked=value;render();};
 $('moment-per-car').onclick=()=>{mode='car';render();};$('moment-fleet').onclick=()=>{mode='fleet';render();};
 for(const id of ['moment-from','moment-through'])$(id).onchange=render;
 function table(headers,rows){const t=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody'),tr=document.createElement('tr');for(const value of headers){const th=document.createElement('th');th.textContent=value;th.scope='col';tr.append(th);}head.append(tr);for(const values of rows){const row=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=value;row.append(td);}body.append(row);}t.append(head,body);return t;}
 function render(){
  const from=$('moment-from').value,through=$('moment-through').value,week=[...$('moment-days').querySelectorAll('input:checked')].map(b=>+b.value),names=[...$('moment-vehicles').querySelectorAll('input:checked')].map(b=>b.value),timeInputs=[...$('moment-times').querySelectorAll('input')],times=[...new Set(timeInputs.map(b=>b.value).filter(Boolean))].sort();
  try{localStorage.setItem('zlw-fleet-moments',JSON.stringify({from,through,week,names,times,mode}));}catch{}
  $('moment-vehicle-summary').textContent=`Wagens kiezen (${names.length} / ${vehicles.length} geselecteerd)`;
  $('moment-per-car').setAttribute('aria-pressed',String(mode==='car'));$('moment-fleet').setAttribute('aria-pressed',String(mode==='fleet'));
  const warnings=[],usable=names.filter(name=>data.Calendars.some(c=>c.Wagen===name&&c.Status==='OK')),bad=names.filter(n=>!usable.includes(n));
  if(bad.length)warnings.push('Niet meegerekend wegens ontbrekende of onvolledige agenda: '+bad.join(', ')+'.');
  const empty=usable.filter(n=>data.Calendars.find(c=>c.Wagen===n)?.Aantal===0);if(empty.length)warnings.push('Geen reserveringen in de export voor '+empty.join(', ')+'. Controleer synchronisatie in Outlook.');
  const valid=from&&through&&from<=through&&from>=data.From&&through<data.Until&&week.length&&usable.length&&times.length&&timeInputs.every(input=>input.value);
  if(!valid)warnings.push('Kies een periode binnen '+data.From+' tot '+data.Until+' (einddatum exclusief), minstens één uitleesbare wagen, een weekdag en geldige tijdstippen.');
  $('moment-output').replaceChildren();$('moment-caption').textContent='';
  function showWarnings(){$('moment-warning').hidden=!warnings.length;$('moment-warning').textContent=warnings.join(' ');}showWarnings();
  if(!valid)return;
  const result=calculateMoments(data.Events,usable,from,through,week,times),groups=result.groups.filter(g=>g.occurrences);
  if(!groups.length){warnings.push('De gekozen weekdagen komen niet voor in deze periode.');showWarnings();return;}
  const label=g=>days[g.day]+' '+g.time;
  const charts=window.FleetCharts;
  if(mode==='car'){
   $('moment-caption').textContent='Per wagen: aantal dagen geboekt op het meetmoment / aantal onderzochte dagen, met het percentage. Bijvoorbeeld 3 / 4 (75%) = op 3 van de 4 maandagen om 10:00 geboekt.';
   const dataTable=table(['Wagen / team',...groups.map(label)],usable.map(name=>{const note=vehicles.find(v=>v.name===name)?.note;return [name+(note?' · '+note:''),...groups.map(g=>{const count=g.counts.get(name);return `${count} / ${g.occurrences} (${fmt(100*count/g.occurrences)}%)`;})];}));
   $('moment-output').append(charts.block('Boekingsfrequentie per wagen','Elke kolom is een weekdag en tijdstip. Elk vakje toont het aandeel dagen waarop de wagen op dat moment geboekt was.',charts.heatmap(usable,groups,name=>vehicles.find(v=>v.name===name)?.note||'',day=>days[day]),dataTable));
  }else{
   $('moment-caption').textContent='Gemiddeld en maximaal gelijktijdig gereserveerde wagens per weekdag en meetmoment. Het totaal bestaat alleen uit de hieronder geselecteerde, uitleesbare wagens. Daaronder staan de exacte aantallen per datum.';
   const fleetTable=table(['Weekdag / tijd','Onderzochte dagen','Gemiddeld bezet / totaal','Bezetting','Maximaal bezet / totaal'],groups.map(g=>[label(g),g.occurrences,`${fmt(g.average)} / ${usable.length}`,fmt(100*g.average/usable.length)+'%',`${g.peak} / ${usable.length}`]));
   $('moment-output').append(charts.block('Wagens in gebruik per meetmoment','Vergelijk het gemiddelde met de piek. De volledige schaal is het aantal geselecteerde, uitleesbare wagens.',charts.bars(groups.map(g=>({label:label(g),values:[g.average,g.peak],displays:[`${fmt(g.average)} / ${usable.length}`,`${g.peak} / ${usable.length}`]})),{max:usable.length,unit:'',series:['Gemiddeld in gebruik','Maximaal in gebruik']}),fleetTable));
   const dateTable=table(['Datum','Weekdag','Tijd','In gebruik / totaal','Bezetting'],result.samples.map(s=>[s.date,days[s.day],s.time,`${s.booked.length} / ${usable.length}`,fmt(100*s.booked.length/usable.length)+'%']));
   $('moment-output').append(charts.block('Gebruik doorheen de periode','Elke kleur is een gekozen tijdstip. De verticale as toont het aantal gereserveerde wagens; de bovengrens is het geselecteerde totaal.',charts.timeline(result.samples,times,usable.length),dateTable));
  }
 }
 render();
})();
