const form = document.getElementById('searchForm');
const originSelect = document.getElementById('origin');
const destinationSelect = document.getElementById('destination');
const message = document.getElementById('message');
const result = document.getElementById('result');

function durationLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[ch]);
}
function showMessage(text, type='error') {
  message.hidden = false;
  message.className = `message ${type}`;
  message.textContent = text;
}
async function loadAirports() {
  try {
    const response = await fetch('/api/airports');
    if (!response.ok) throw new Error('Could not load airport list.');
    const airports = await response.json();
    const options = airports.map(a =>
      `<option value="${escapeHtml(a.code)}">${escapeHtml(a.city)} — ${escapeHtml(a.country)} (${escapeHtml(a.code)})</option>`
    ).join('');
    originSelect.innerHTML = options;
    destinationSelect.innerHTML = options;
    originSelect.value = 'ACC';
    destinationSelect.value = 'LHR';
  } catch (error) {
    showMessage(error.message);
  }
}
function renderResult(data) {
  const title = data.preference === 'price' ? 'Cheapest route' : 'Fastest route';
  const legs = data.legs.map((leg, index) => `
    <article class="flight-leg">
      <div class="leg-number">${index + 1}</div>
      <div class="leg-main">
        <div class="leg-route">
          <strong>${escapeHtml(leg.from_city)} <span>${escapeHtml(leg.from_code)}</span></strong>
          <span class="leg-arrow">→</span>
          <strong>${escapeHtml(leg.to_city)} <span>${escapeHtml(leg.to_code)}</span></strong>
        </div>
        <p>${escapeHtml(leg.airline)} · ${escapeHtml(leg.flight_number)}</p>
      </div>
      <div class="leg-meta"><strong>$${Number(leg.price).toFixed(2)}</strong><small>${durationLabel(Number(leg.duration_minutes))}</small></div>
    </article>`).join('');

  result.innerHTML = `
    <div class="result-title">
      <div><p class="eyebrow">YOUR RECOMMENDED ITINERARY</p><h2>${title}</h2></div>
      <span class="result-badge">${data.stops} connection${data.stops === 1 ? '' : 's'}</span>
    </div>
    <div class="totals">
      <div><small>Total fare</small><strong>$${Number(data.totalPrice).toFixed(2)}</strong></div>
      <div><small>Total flight time</small><strong>${durationLabel(data.totalDuration)}</strong></div>
      <div><small>Stops</small><strong>${data.stops}</strong></div>
    </div>
    <div class="route-line">${legs}</div>
    <p class="algorithm-note">Calculated with <b>Dijkstra's algorithm</b>, using ${data.preference === 'price' ? 'ticket price' : 'flight duration'} as the edge weight.</p>`;
  result.hidden = false;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  result.hidden = true;
  message.hidden = true;
  const preference = new FormData(form).get('preference');
  try {
    const response = await fetch('/api/routes/search', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        origin: originSelect.value,
        destination: destinationSelect.value,
        preference
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Route search failed.');
    renderResult(data);
  } catch (error) {
    showMessage(error.message);
  }
});
loadAirports();