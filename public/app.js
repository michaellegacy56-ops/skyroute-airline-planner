const form=document.getElementById('searchForm');
const originSelect=document.getElementById('origin');
const destinationSelect=document.getElementById('destination');
const maxConnections=document.getElementById('maxConnections');
const message=document.getElementById('message');
const result=document.getElementById('result');
const swapButton=document.getElementById('swapRoute');

// Interactive Leaflet map with an animated demonstration aircraft.
const airportCoords={ACC:[5.6052,-0.1668],KMS:[6.7146,-1.5906],TML:[9.5572,-0.8632],LHR:[51.47,-0.4543],DXB:[25.2532,55.3657],NBO:[-1.3192,36.9278],LOS:[6.5774,3.3212],ABJ:[5.2614,-3.9263],ADD:[8.9779,38.7993],JNB:[-26.1367,28.2411]};
const airportNames={ACC:'Accra, Ghana',KMS:'Kumasi, Ghana',TML:'Tamale, Ghana',LHR:'London, United Kingdom',DXB:'Dubai, UAE',NBO:'Nairobi, Kenya',LOS:'Lagos, Nigeria',ABJ:'Abidjan, Côte d’Ivoire',ADD:'Addis Ababa, Ethiopia',JNB:'Johannesburg, South Africa'};
let routeMap=null,routeLine=null,planeMarker=null,animationFrame=null;
function initRouteMap(){
 const el=document.getElementById('skyrouteMap');if(!el||!window.L)return;
 routeMap=L.map(el,{scrollWheelZoom:false}).setView([13,5],2.7);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(routeMap);
 Object.entries(airportCoords).forEach(([code,coord])=>L.circleMarker(coord,{radius:6,color:'#fff',weight:2,fillColor:'#138d7d',fillOpacity:1}).addTo(routeMap).bindPopup(`<b>${airportNames[code]||code}</b><br>Airport: ${code}`));
 showAnimatedRoute(['ACC','LHR'],'Accra (ACC) → London (LHR)');
 setTimeout(()=>routeMap.invalidateSize(),250);
}
function showAnimatedRoute(codes,label){
 if(!routeMap||!window.L)return;const valid=codes.filter(code=>airportCoords[code]);if(valid.length<2)return;
 const points=valid.map(code=>airportCoords[code]);if(routeLine)routeMap.removeLayer(routeLine);if(planeMarker)routeMap.removeLayer(planeMarker);if(animationFrame)cancelAnimationFrame(animationFrame);
 routeLine=L.polyline(points,{color:'#138d7d',weight:4,opacity:.9,dashArray:'9 9'}).addTo(routeMap);
 valid.forEach((code,i)=>L.circleMarker(airportCoords[code],{radius:7,color:'#fff',weight:2,fillColor:i===0?'#0c6f62':'#e2a34b',fillOpacity:1}).addTo(routeMap).bindTooltip(`${i===0?'Departure':'Stop / destination'}: ${airportNames[code]||code} (${code})`));
 const icon=L.divIcon({className:'',html:'<div class="plane-marker"><span>✈</span></div>',iconSize:[34,34],iconAnchor:[17,17]});planeMarker=L.marker(points[0],{icon,interactive:false}).addTo(routeMap);
 const labelEl=document.getElementById('mapRouteLabel');if(labelEl)labelEl.textContent=label;
 routeMap.fitBounds(routeLine.getBounds().pad(.24),{animate:true,duration:.8});
 let segment=0,progress=0,last=0;const speed=0.00016;
 function animate(ts){if(!routeMap||!planeMarker)return;if(!last)last=ts;const delta=Math.min(ts-last,40);last=ts;progress+=delta*speed;while(progress>=1&&segment<points.length-2){progress-=1;segment++;}if(segment>=points.length-1){segment=0;progress=0;}const a=points[segment],b=points[segment+1];const lat=a[0]+(b[0]-a[0])*progress,lng=a[1]+(b[1]-a[1])*progress;planeMarker.setLatLng([lat,lng]);animationFrame=requestAnimationFrame(animate);}
 animationFrame=requestAnimationFrame(animate);
}


function money(value){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(value));}
function durationLabel(minutes){const h=Math.floor(minutes/60),m=minutes%60;return h?`${h}h ${String(m).padStart(2,'0')}m`:`${m}m`;}
function safe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function showMessage(text){message.hidden=false;message.textContent=text;}
function hideMessage(){message.hidden=true;message.textContent='';}

async function loadAirports(){
  try{
    const response=await fetch('/api/airports');
    if(!response.ok)throw new Error('Airport list could not be loaded. Check the database connection.');
    const airports=await response.json();
    const options=airports.map(a=>`<option value="${safe(a.code)}">${safe(a.city)}, ${safe(a.country)} · ${safe(a.code)}</option>`).join('');
    originSelect.innerHTML='<option value="">Select departure airport</option>'+options;
    destinationSelect.innerHTML='<option value="">Select destination airport</option>'+options;
    originSelect.value='ACC';destinationSelect.value='LHR';
  }catch(error){showMessage(error.message);}
}

function renderResult(data){
  const preference=data.preference==='price'?'Lowest total fare':'Shortest total journey time';
  const legs=data.legs.map((leg,index)=>{
    const item=`<article class="flight-leg"><div><div class="leg-route"><strong>${safe(leg.from_city)} <span>${safe(leg.from_code)}</span></strong><span>→</span><strong>${safe(leg.to_city)} <span>${safe(leg.to_code)}</span></strong></div><div class="leg-details">${safe(leg.airline)} · ${safe(leg.flight_number)} · ${durationLabel(leg.duration_minutes)}</div></div><div class="leg-price">${money(leg.price)}<small>Flight ${index+1}</small></div></article>`;
    const connection=index<data.legs.length-1?'<div class="connection-note">Connection · continue to the next flight</div>':'';
    return item+connection;
  }).join('');
  result.innerHTML=`<div class="result-header"><div><div class="section-kicker">YOUR SUGGESTED ITINERARY</div><h3>${preference}</h3></div><span class="route-pill">${data.stops===0?'Non-stop':`${data.stops} connection${data.stops===1?'':'s'}`}</span></div>
  <div class="result-stats"><div class="stat"><small>Estimated total fare</small><b>${money(data.totalPrice)}</b></div><div class="stat"><small>Total flight time</small><b>${durationLabel(data.totalDuration)}</b></div><div class="stat"><small>Airline legs</small><b>${data.legs.length}</b></div></div><div class="itinerary">${legs}</div>`;
  result.hidden=false;
  const routeCodes=[data.legs[0]?.from_code,...data.legs.map(leg=>leg.to_code)].filter(Boolean);
  showAnimatedRoute(routeCodes,routeCodes.join(' → '));
  document.getElementById('live-map')?.scrollIntoView({behavior:'smooth',block:'center'});
}
form.addEventListener('change',event=>{
  if(event.target.name==='preference')document.querySelectorAll('.priority-option').forEach(el=>el.classList.toggle('selected',el.contains(event.target)));
});
swapButton.addEventListener('click',()=>{const from=originSelect.value;originSelect.value=destinationSelect.value;destinationSelect.value=from;});
form.addEventListener('submit',async event=>{
  event.preventDefault();hideMessage();result.hidden=true;
  if(!originSelect.value||!destinationSelect.value){showMessage('Choose both a departure airport and a destination.');return;}
  const preference=new FormData(form).get('preference');
  const button=form.querySelector('.search-button');button.disabled=true;button.querySelector('span').textContent='Finding your route…';
  try{
    const response=await fetch('/api/routes/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:originSelect.value,destination:destinationSelect.value,preference,maxConnections:Number(maxConnections.value)})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'We could not find a route for this search.');
    renderResult(data);
  }catch(error){showMessage(error.message);}
  finally{button.disabled=false;button.querySelector('span').textContent='Find my route';}
});
document.querySelectorAll('.destination-card').forEach(card=>card.addEventListener('click',()=>{
  originSelect.value=card.dataset.from;destinationSelect.value=card.dataset.to;document.getElementById('search').scrollIntoView({behavior:'smooth'});
  form.requestSubmit();
}));
loadAirports();

window.addEventListener('load',initRouteMap);
