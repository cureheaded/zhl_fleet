'use strict';
window.FleetCharts=(()=>{
 const colors=['#147d70','#d18a28','#536ac4','#b34f77','#4d8d3c','#967143','#3885ad'];
 const fmt=n=>new Intl.NumberFormat('nl-BE',{maximumFractionDigits:1}).format(n);
 function node(tag,attrs={},text){const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;}
 function svg(width,height,label){return node('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':label,class:'fleet-svg'});}
 function details(table){const d=document.createElement('details'),s=document.createElement('summary'),scroll=document.createElement('div');d.className='chart-data';s.textContent='Toon data';scroll.className='scroll';scroll.append(table);d.append(s,scroll);return d;}
 function block(title,description,graphic,table){const section=document.createElement('section'),h=document.createElement('h2'),p=document.createElement('p'),scroll=document.createElement('div');section.className='chart-block';h.textContent=title;p.className='muted';p.textContent=description;scroll.className='chart-scroll';scroll.append(graphic);section.append(h,p,scroll);if(table)section.append(details(table));return section;}
 function table(headers,rows){const t=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody'),tr=document.createElement('tr');for(const value of headers){const th=document.createElement('th');th.textContent=value;th.scope='col';tr.append(th);}head.append(tr);for(const values of rows){const row=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=value;row.append(td);}body.append(row);}t.append(head,body);return t;}
 function bars(rows,{max=100,unit='%',label='Bezetting',series=['Bezetting']}={}){
  const wrap=document.createElement('div');wrap.className='responsive-bars';wrap.setAttribute('role','img');wrap.setAttribute('aria-label',label);
  if(series.length>1)wrap.append(legend(series));
  const scale=max>0?max:1;
  for(const row of rows){const group=document.createElement('div'),name=document.createElement('div'),tracks=document.createElement('div');group.className='chart-bar-row';name.className='chart-bar-name';name.textContent=row.label;tracks.className='chart-bar-tracks';
   (row.values||[row.value]).forEach((value,j)=>{const pct=100*value/scale,line=document.createElement('div'),track=document.createElement('div'),fill=document.createElement('div'),inside=document.createElement('span'),amount=document.createElement('span');line.className='chart-bar-line';track.className='chart-bar-track';fill.className='chart-bar-fill';fill.style.width=Math.max(0,Math.min(100,pct))+'%';fill.style.background=colors[j%colors.length];inside.className='chart-bar-percent';inside.textContent=fmt(pct)+'%';inside.style.color=pct>=18?'white':'#184c40';amount.className='chart-bar-amount';amount.textContent=row.displays?.[j]||(unit==='%'?'':fmt(value)+unit);track.title=`${row.label} · ${series[j]||''}: ${fmt(value)}${unit} (${fmt(pct)}%)`;track.append(fill,inside);line.append(track,amount);tracks.append(line);});
   group.append(name,tracks);wrap.append(group);
  }
  return wrap;
 }
 function legend(labels){const el=document.createElement('div');el.className='chart-legend';labels.forEach((name,i)=>{const span=document.createElement('span'),dot=document.createElement('i');dot.style.background=colors[i%colors.length];span.append(dot,document.createTextNode(name));el.append(span);});return el;}
 function heatmap(names,groups,noteFor,dayName){
  const left=300,top=100,cell=92,row=48,width=left+groups.length*cell+20,height=top+names.length*row+20,chart=svg(width,height,'Boekingsfrequentie per wagen, weekdag en meetmoment');chart.style.minWidth=width+'px';
  groups.forEach((g,j)=>{const x=left+j*cell+cell/2;chart.append(node('text',{x,y:top-44,'text-anchor':'middle','font-size':12,fill:'#536e64'},dayName(g.day)),node('text',{x,y:top-25,'text-anchor':'middle','font-size':14,fill:'#243f36'},g.time));});
  names.forEach((name,i)=>{const y=top+i*row,full=name+(noteFor(name)?' · '+noteFor(name):''),text=node('text',{x:left-12,y:y+25,'text-anchor':'end','font-size':12,fill:'#243f36'},full.length>43?full.slice(0,42)+'…':full);text.append(node('title',{},full));chart.append(text);
   groups.forEach((g,j)=>{const count=g.counts.get(name),pct=100*count/g.occurrences,x=left+j*cell,rect=node('rect',{x,y,width:cell-5,height:row-5,rx:6,fill:`hsl(166 48% ${97-pct*.62}%)`});rect.append(node('title',{},`${full} · ${dayName(g.day)} ${g.time}: ${count} / ${g.occurrences} (${fmt(pct)}%)`));chart.append(rect,node('text',{x:x+(cell-5)/2,y:y+26,'text-anchor':'middle','font-size':13,fill:pct>60?'#fff':'#184c40'},fmt(pct)+'%'));});
  });const wrap=document.createElement('div'),caption=document.createElement('p');caption.className='muted';caption.textContent='Licht = weinig geboekt · Donkergroen = vaak geboekt. Beweeg over een vakje voor de aantallen.';wrap.append(caption,chart);return wrap;
 }
 function timeline(samples,times,total){
  const dates=[...new Set(samples.map(s=>s.date))],width=Math.max(850,dates.length*8),height=340,left=48,right=22,top=22,bottom=65,plot=width-left-right,chart=svg(width,height,'Aantal gereserveerde wagens per datum en meetmoment');chart.style.minWidth=width+'px';
  const y=n=>top+(height-top-bottom)*(1-n/Math.max(1,total)),x=i=>left+(dates.length===1?plot/2:plot*i/(dates.length-1));
  for(let i=0;i<=4;i++){const value=total*i/4;chart.append(node('line',{x1:left,x2:width-right,y1:y(value),y2:y(value),stroke:'#dce7e2'}),node('text',{x:left-10,y:y(value)+4,'text-anchor':'end','font-size':12,fill:'#536e64'},fmt(value)));}
  const limit=Math.max(1,Math.ceil(dates.length/10));dates.forEach((date,i)=>{if(i%limit===0||i===dates.length-1)chart.append(node('text',{x:x(i),y:height-bottom+24,'text-anchor':'middle','font-size':11,fill:'#536e64'},date.slice(8)+'/'+date.slice(5,7)));});
  const index=new Map(dates.map((date,i)=>[date,i]));times.forEach((time,j)=>{const rows=samples.filter(s=>s.time===time);chart.append(node('polyline',{points:rows.map(s=>`${x(index.get(s.date))},${y(s.booked.length)}`).join(' '),fill:'none',stroke:colors[j%colors.length],'stroke-width':2}));rows.forEach(s=>{const dot=node('circle',{cx:x(index.get(s.date)),cy:y(s.booked.length),r:3,fill:colors[j%colors.length]});dot.append(node('title',{},`${s.date} ${time}: ${s.booked.length} / ${total} wagens`));chart.append(dot);});});
  const wrap=document.createElement('div');wrap.append(legend(times),chart);return wrap;
 }
 return {bars,heatmap,timeline,table,block,details};
})();
