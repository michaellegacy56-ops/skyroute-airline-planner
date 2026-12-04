const form=document.getElementById('searchForm');
const originSelect=document.getElementById('origin');
const destinationSelect=document.getElementById('destination');
const maxConnections=document.getElementById('maxConnections');
const message=document.getElementById('message');
const result=document.getElementById('result');
const swapButton=document.getElementById('swapRoute');
const airportCoords={ACC:[5.6052,-0.1668],KMS:[6.7146,-1.5906],TML:[9.5572,-0.8632],TAK:[4.8961,-1.7748],NYI:[7.3618,-2.3288],HO:[6.6008,0.4713],WAI:[10.0601,-2.5077],LHR:[51.47,-0.4543],DXB:[25.2532,55.3657],NBO:[-1.3192,36.9278],LOS:[6.5774,3.3212],ABJ:[5.2614,-3.9263],DOH:[25.2731,51.6081],IST:[41.2753,28.7519],CDG:[49.0097,2.5479]};
const airportNames={ACC:'Accra, Ghana',KMS:'Kumasi, Ghana',TML:'Tamale, Ghana',TAK:'Takoradi, Ghana',NYI:'Sunyani, Ghana',HO:'Ho, Ghana',WAI:'Wa, Ghana',LHR:'London, United Kingdom',DXB:'Dubai, United Arab Emirates',NBO:'Nairobi, Kenya',LOS:'Lagos, Nigeria',ABJ:'Abidjan, Côte d’Ivoire',DOH:'Doha, Qatar',IST:'Istanbul, Türkiye',CDG:'Paris, France'};
let routeMap=null,routeLine=null,planeMarker=null,animationFrame=null,airportMarkers={},originPicker=null,destinationPicker=null,mapPickStep='origin';
function safe(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function money(value){return new Intl.NumberFormat('en-GH',{style:'currency',currency:'GHS',maximumFractionDigits:0}).format(Number(value));}
function durationLabel(minutes){const h=Math.floor(minutes/60),m=minutes%60;return h?`${h}h ${String(m).padStart(2,'0')}m`:`${m}m`;}
function showMessage(text){message.hidden=false;message.textContent=text;}
function hideMessage(){message.hidden=true;message.textContent='';}
function setPickerValue(picker,select,value){select.value=value;if(picker)picker.setValue(value,true);}
function initPickers(){if(!window.TomSelect)return;const config={create:false,allowEmptyOption:true,placeholder:'Type a city, country or airport code…',maxOptions:100,searchField:['text','value']};originPicker=new TomSelect(originSelect,{...config,onChange:()=>{mapPickStep='destination';}});destinationPicker=new TomSelect(destinationSelect,{...config,onChange:()=>{mapPickStep='origin';}});}
function initDestinationCarousel(){
  const grid=document.getElementById('destinationGrid');
  const carousel=document.getElementById('destinationCarousel');
  const next=carousel?.querySelector('.destination-next');
  const prev=carousel?.querySelector('.destination-prev');
  const progress=document.getElementById('destinationProgress');
  if(!grid||!carousel||carousel.dataset.ready)return;
  carousel.dataset.ready='true';
  const move=direction=>{
    const card=grid.querySelector('.destination-card');
    const gap=parseFloat(getComputedStyle(grid).columnGap)||16;
    const distance=card?card.getBoundingClientRect().width+gap:grid.clientWidth*.8;
    grid.scrollBy({left:direction*distance*2,behavior:'smooth'});
  };
  next?.addEventListener('click',()=>move(1));
  prev?.addEventListener('click',()=>move(-1));
  // Hovering the next/previous control previews the next group; click remains available for touch and keyboard.
  next?.addEventListener('pointerenter',()=>{if(matchMedia('(hover: hover)').matches)move(1);});
  prev?.addEventListener('pointerenter',()=>{if(matchMedia('(hover: hover)').matches)move(-1);});
  const update=()=>{
    const max=Math.max(1,grid.scrollWidth-grid.clientWidth);
    if(progress)progress.style.width=`${Math.min(100,Math.max(0,grid.scrollLeft/max*100))}%`;
    const atStart=grid.scrollLeft<=4,atEnd=grid.scrollLeft>=max-4;
    if(prev)prev.disabled=atStart;
    if(next)next.disabled=atEnd;
  };
  grid.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  requestAnimationFrame(update);
}
function renderDestinationCards(airports){
  const grid=document.getElementById('destinationGrid');
  const count=document.getElementById('destinationCount');
  if(!grid)return;
  const destinations=airports.filter(a=>a.code!=='ACC').sort((a,b)=>a.city.localeCompare(b.city));
  if(count)count.textContent=`${destinations.length} destinations · live from your airport database`;
  if(!destinations.length){grid.innerHTML='<p class="destination-loading">No destinations are available yet.</p>';return;}
  grid.innerHTML=destinations.map((airport,index)=>`<button class="destination-card destination-auto" style="--card-index:${index}" data-from="ACC" data-to="${safe(airport.code)}" aria-label="Find a route from Accra to ${safe(airport.city)}, ${safe(airport.country)}"><span class="destination-card-top"><span class="destination-code">ACC <i>→</i> ${safe(airport.code)}</span><span class="destination-index">${String(index+1).padStart(2,'0')}</span></span><span class="destination-orbit" aria-hidden="true">✈</span><span class="destination-card-bottom"><span class="destination-country">${safe(airport.country)}</span><span class="destination-name">Accra to ${safe(airport.city)}</span><span class="destination-cta">Explore this journey <b>↗</b></span></span></button>`).join('');
  grid.querySelectorAll('.destination-card').forEach(card=>card.addEventListener('click',()=>{setPickerValue(originPicker,originSelect,card.dataset.from);setPickerValue(destinationPicker,destinationSelect,card.dataset.to);document.getElementById('search').scrollIntoView({behavior:'smooth'});form.requestSubmit();}));
  initDestinationCarousel();
}
async function loadAirports(){try{const response=await fetch('/api/airports');if(!response.ok)throw new Error('Airport list could not be loaded. Check the database connection.');const airports=await response.json();const options=airports.map(a=>`<option value="${safe(a.code)}">${safe(a.city)}, ${safe(a.country)} · ${safe(a.code)}</option>`).join('');originSelect.innerHTML='<option value="">Select departure city</option>'+options;destinationSelect.innerHTML='<option value="">Select destination city</option>'+options;initPickers();setPickerValue(originPicker,originSelect,'ACC');setPickerValue(destinationPicker,destinationSelect,'LHR');renderDestinationCards(airports);}catch(error){showMessage(error.message);const grid=document.getElementById('destinationGrid');if(grid)grid.innerHTML='<p class="destination-loading">Destinations could not load. Please check your database connection.</p>';}}
function clearRouteLayers(){if(routeLine)routeMap.removeLayer(routeLine);if(planeMarker)routeMap.removeLayer(planeMarker);if(animationFrame)cancelAnimationFrame(animationFrame);routeLine=null;planeMarker=null;}
function showAnimatedRoute(codes,label){if(!routeMap||!window.L)return;const valid=codes.filter(code=>airportCoords[code]);if(valid.length<2)return;const points=valid.map(code=>airportCoords[code]);clearRouteLayers();routeLine=L.polyline(points,{color:'#118b7c',weight:5,opacity:.95,dashArray:'10 8'}).addTo(routeMap);const icon=L.divIcon({className:'',html:'<div class="plane-marker"><span>✈</span></div>',iconSize:[36,36],iconAnchor:[18,18]});planeMarker=L.marker(points[0],{icon,interactive:false}).addTo(routeMap);document.getElementById('mapRouteLabel').textContent=label;routeMap.fitBounds(routeLine.getBounds().pad(.25),{animate:true,duration:.8});let segment=0,progress=0,last=0;function animate(ts){if(!routeMap||!planeMarker)return;if(!last)last=ts;const delta=Math.min(ts-last,40);last=ts;progress+=delta*.00012;while(progress>=1){progress-=1;segment=(segment+1)%(points.length-1);}const a=points[segment],b=points[segment+1];planeMarker.setLatLng([a[0]+(b[0]-a[0])*progress,a[1]+(b[1]-a[1])*progress]);animationFrame=requestAnimationFrame(animate);}animationFrame=requestAnimationFrame(animate);}
function chooseFromMap(code){if(!airportNames[code])return;if(mapPickStep==='origin'){setPickerValue(originPicker,originSelect,code);mapPickStep='destination';showMessage(`${airportNames[code]} selected as departure. Now choose your destination on the map or in the destination field.`);}else{setPickerValue(destinationPicker,destinationSelect,code);mapPickStep='origin';hideMessage();showMessage(`${airportNames[code]} selected as destination. Click Find my route to compare journeys.`);} }
function initRouteMap(){const el=document.getElementById('skyrouteMap');if(!el||!window.L)return;routeMap=L.map(el,{scrollWheelZoom:true}).setView([12,2],3);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(routeMap);Object.entries(airportCoords).forEach(([code,coord])=>{const marker=L.circleMarker(coord,{radius:7,color:'#fff',weight:2,fillColor:'#168d7e',fillOpacity:1}).addTo(routeMap).bindPopup(`<b>${airportNames[code]||code}</b><br>Airport: ${code}<br><button class="map-select-btn" data-code="${code}">Use this airport</button>`);marker.on('popupopen',()=>{const btn=document.querySelector(`.map-select-btn[data-code="${code}"]`);btn?.addEventListener('click',()=>{chooseFromMap(code);marker.closePopup();});});airportMarkers[code]=marker;});document.getElementById('mapReset')?.addEventListener('click',()=>routeMap.setView([12,2],3));setTimeout(()=>routeMap.invalidateSize(),250);}
function renderResult(data){const preference=data.preference==='price'?'Lowest sample fare':'Fastest available journey';const legs=data.legs.map((leg,index)=>{const item=`<article class="flight-leg"><div><div class="leg-route"><strong>${safe(leg.from_city)} <span>${safe(leg.from_code)}</span></strong><span>→</span><strong>${safe(leg.to_city)} <span>${safe(leg.to_code)}</span></strong></div><div class="leg-details">${safe(leg.airline)} · ${safe(leg.flight_number)} · ${durationLabel(leg.duration_minutes)}</div></div><div class="leg-price">${money(leg.priceGhs)}<small>Flight ${index+1}</small></div></article>`;return item+(index<data.legs.length-1?'<div class="connection-note">Connection · continue to the next flight</div>':'');}).join('');result.innerHTML=`<div class="result-header"><div><div class="section-kicker">YOUR SUGGESTED ITINERARY</div><h3>${preference}</h3></div><span class="route-pill">${data.stops===0?'Non-stop':`${data.stops} connection${data.stops===1?'':'s'}`}</span></div><div class="result-stats"><div class="stat"><small>Estimated sample fare · GHS</small><b>${money(data.totalPriceGhs)}</b></div><div class="stat"><small>Total flight time</small><b>${durationLabel(data.totalDuration)}</b></div><div class="stat"><small>Flight segments</small><b>${data.legs.length}</b></div></div><div class="itinerary">${legs}</div><p class="currency-note">Sample GHS conversion rate: 1 USD = ${data.demoExchangeRate} GHS. This is a presentation estimate, not a live exchange quote.</p>`;result.hidden=false;const codes=[data.legs[0]?.from_code,...data.legs.map(l=>l.to_code)].filter(Boolean);showAnimatedRoute(codes,codes.map(c=>airportNames[c]||c).join(' → '));document.getElementById('live-map')?.scrollIntoView({behavior:'smooth',block:'center'});}
form.addEventListener('change',event=>{if(event.target.name==='preference')document.querySelectorAll('.priority-option').forEach(el=>el.classList.toggle('selected',el.contains(event.target)));});
swapButton.addEventListener('click',()=>{const from=originSelect.value,to=destinationSelect.value;setPickerValue(originPicker,originSelect,to);setPickerValue(destinationPicker,destinationSelect,from);});
form.addEventListener('submit',async event=>{event.preventDefault();hideMessage();result.hidden=true;if(!originSelect.value||!destinationSelect.value){showMessage('Choose both a departure city and a destination city.');return;}if(originSelect.value===destinationSelect.value){showMessage('Choose two different cities for your journey.');return;}const preference=new FormData(form).get('preference');const button=form.querySelector('.search-button');button.disabled=true;button.querySelector('span').textContent='Finding the best route…';try{const response=await fetch('/api/routes/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:originSelect.value,destination:destinationSelect.value,preference,maxConnections:Number(maxConnections.value)})});const data=await response.json();if(!response.ok)throw new Error(data.error||'We could not find a route for this search.');renderResult(data);}catch(error){showMessage(error.message);}finally{button.disabled=false;button.querySelector('span').textContent='Find my route';}});

loadAirports();window.addEventListener('load',initRouteMap);
