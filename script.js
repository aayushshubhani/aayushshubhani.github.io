/* =========================================================
   0. API KEY (ENTER YOUR OWN)
========================================================= */

const API_KEY = "0e6dbc658a3309cc90807e0f14f036d3"; // Replace with yours



/* =========================================================
   1. LIVE WEATHER + LIVE AQI
========================================================= */

async function getLiveData(lat, lon) {
  try {
    // Weather API
    let weatherURL =
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}` +
      `&appid=${API_KEY}&units=metric`;

    const weatherRes = await fetch(weatherURL);
    const weather = await weatherRes.json();

    // AQI API (Air Pollution)
    let aqiURL =
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}` +
      `&appid=${API_KEY}`;

    const aqiRes = await fetch(aqiURL);
    const aqiData = await aqiRes.json();

    const temperature = weather.main.temp;
    const description = weather.weather[0].description;

    // AQI 1–5
    const aqiRaw = aqiData.list[0].main.aqi;
    const aqiPercent = aqiRaw * 20;

    updateDashboardLive(temperature, description, aqiPercent, aqiRaw);
  } catch (err) {
    console.error("Weather/AQI Fetch Error:", err);
  }
}

function updateDashboardLive(temp, desc, aqiPercent, aqiRaw) {
  document.getElementById("tempVal").textContent = temp + "°C";
  document.getElementById("weatherDesc").textContent = desc;

  document.getElementById("aqiVal").textContent = aqiPercent;
  document.getElementById("aqiBar").style.width = aqiPercent + "%";

  const meta =
    aqiRaw === 1 ? "Good" :
    aqiRaw === 2 ? "Fair" :
    aqiRaw === 3 ? "Moderate" :
    aqiRaw === 4 ? "Poor" :
    "Very Poor";

  document.getElementById("aqiStatus").textContent = meta;
  document.getElementById("aqiMeta").textContent = `AQI Level: ${aqiRaw}`;
}

/* CLOCK */
function updateClock() {
  const now = new Date();
  document.getElementById("timeVal").textContent = now.toLocaleTimeString();
  document.getElementById("dateVal").textContent = now.toDateString();
}
setInterval(updateClock, 1000);
updateClock();

/* LOCATION */
function getLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        getLiveData(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        updateDashboardLive(27, "Partly Cloudy", 60, 3);
      }
    );
  }
}
getLocation();



/* =========================================================
   2. TRAFFIC + SNAPSHOT SIMULATION
========================================================= */

function updateTraffic() {
  let hour = new Date().getHours();
  let val = hour >= 8 && hour <= 10 ? 80 :
            hour >= 17 && hour <= 20 ? 90 :
            40;

  document.getElementById("trafficVal").textContent = val + "%";
  document.getElementById("trafficBar").style.width = val + "%";

  document.getElementById("trafficNote").textContent =
    val > 70 ? "Heavy Traffic" :
    val > 50 ? "Moderate Traffic" :
    "Light Traffic";

  // Snapshot bars
  document.getElementById("parkBar").style.width = (50 + Math.random()*40) + "%";
  document.getElementById("transBar").style.width = (40 + Math.random()*50) + "%";
}
setInterval(updateTraffic, 4000);
updateTraffic();



/* =========================================================
   3. ALERTS PAGE
========================================================= */

const alertsData = [
  { id: 1, type: "traffic", title: "Accident on River Ave", time: "2025-11-14T09:10", desc: "Minor collision; expect delays." },
  { id: 2, type: "weather", title: "Light Rain Warning", time: "2025-11-14T06:00", desc: "Carry umbrellas." },
  { id: 3, type: "health", title: "Vaccination Drive", time: "2025-11-10T08:00", desc: "Free vaccination at centers." },
  { id: 4, type: "notice", title: "Library Closed", time: "2025-11-13T09:00", desc: "Closed for maintenance." },
  { id: 5, type: "traffic", title: "Road Work on 7th St", time: "2025-11-12T07:00", desc: "Lane closures happening." }
];

function renderAlerts(filter = "all", sort = "newest") {
  let out = [...alertsData];

  if (filter !== "all") out = out.filter(a => a.type === filter);

  if (sort === "newest") out.sort((a,b) => new Date(b.time) - new Date(a.time));
  if (sort === "oldest") out.sort((a,b) => new Date(a.time) - new Date(b.time));
  if (sort === "type") out.sort((a,b) => a.type.localeCompare(b.type));

  document.getElementById("alertsList").innerHTML = out.map(a => `
      <div class="alert">
        <strong>${a.title}</strong>
        <div class="meta">${new Date(a.time).toLocaleString()}</div>
        <div class="meta">${a.desc}</div>
        <div class="meta">Category: ${a.type}</div>
      </div>
  `).join("");
}

document.querySelectorAll(".filter-btn").forEach(btn =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderAlerts(btn.dataset.filter, document.getElementById("sortSelect").value);
  })
);

document.getElementById("sortSelect").addEventListener("change", () => {
  const filter = document.querySelector(".filter-btn.active").dataset.filter;
  renderAlerts(filter, document.getElementById("sortSelect").value);
});

renderAlerts();



/* =========================================================
   4. ZONE MAP — MODAL POPUPS
========================================================= */

const zoneDetails = {
  park:     { name:"Central Park", info:"Jogging tracks & greenery.", contact:"+91 800-111-2222", hours:"6 AM – 10 PM" },
  hospital: { name:"City Hospital", info:"24/7 Emergency services.", contact:"+91 800-333-4444", hours:"Open 24/7" },
  school:   { name:"Northside High", info:"Public high school.", contact:"+91 800-555-6666", hours:"8 AM – 4 PM" },
  mall:     { name:"Lumen Mall", info:"Shops, cinema & food court.", contact:"+91 800-777-8888", hours:"10 AM – 11 PM" }
};

document.querySelectorAll(".zone-g").forEach(zone =>
  zone.addEventListener("click", () => {
    const z = zoneDetails[zone.id];
    openModal(z.name, `${z.info}\n\nContact: ${z.contact}\nHours: ${z.hours}`);
  })
);



/* =========================================================
   5. REAL MAP (Leaflet)
========================================================= */

function loadRealMap() {
  if (window.mapLoaded) return;
  window.mapLoaded = true;

  const map = L.map("realMap").setView([28.6139, 77.2090], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
  }).addTo(map);

  const places = [
    { name: "Central Park", lat: 28.605, lon: 77.210 },
    { name: "City Hospital", lat: 28.620, lon: 77.200 },
    { name: "Northside High", lat: 28.618, lon: 77.225 },
    { name: "Lumen Mall", lat: 28.630, lon: 77.240 }
  ];

  places.forEach(p => {
    L.marker([p.lat, p.lon])
      .addTo(map)
      .bindPopup(`<b>${p.name}</b>`);
  });

  // User location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      L.marker([pos.coords.latitude, pos.coords.longitude])
        .addTo(map)
        .bindPopup("<b>You Are Here</b>")
        .openPopup();
      map.setView([pos.coords.latitude, pos.coords.longitude], 13);
    });
  }
}



/* =========================================================
   6. MAP TABS SWITCHING
========================================================= */

document.querySelectorAll(".map-tab").forEach(tab => {
  tab.addEventListener("click", () => {

    // Switch tab style
    document.querySelectorAll(".map-tab").forEach(b => b.classList.remove("active"));
    tab.classList.add("active");

    // Switch map panel
    document.querySelectorAll(".map-panel").forEach(p => p.classList.remove("active"));
    document.getElementById(tab.dataset.map).classList.add("active");

    // Load real map only once
    if (tab.dataset.map === "realMapWrap") {
      setTimeout(loadRealMap, 200);
    }
  });
});



/* =========================================================
   7. FEEDBACK FORM
========================================================= */

document.getElementById("feedbackForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = document.getElementById("fbName").value.trim();
  const email = document.getElementById("fbEmail").value.trim();
  const msg = document.getElementById("fbMsg").value.trim();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!name)   return openModal("Error", "Please enter your name.");
  if (!emailValid.test(email)) return openModal("Error", "Enter a valid email.");
  if (!msg)    return openModal("Error", "Please type your message.");

  openModal("Feedback Submitted", `Thanks, ${name}! Follow us for updates:\nInstagram: @CityPulseOfficial`);
  document.getElementById("feedbackForm").reset();
});



/* =========================================================
   8. THEME TOGGLE
========================================================= */

const themeToggle = document.getElementById("themeToggle");

if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light");
  themeToggle.textContent = "🌙 Dark";
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");

  const mode = document.body.classList.contains("light") ? "light" : "dark";
  localStorage.setItem("theme", mode);
  themeToggle.textContent = mode === "light" ? "🌙 Dark" : "☀ Light";
});



/* =========================================================
   9. MODAL SYSTEM
========================================================= */

const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle    = document.getElementById("modalTitle");
const modalBody     = document.getElementById("modalBody");
const modalOk       = document.getElementById("modalOk");

function openModal(title, msg) {
  modalTitle.textContent = title;
  modalBody.textContent  = msg;
  modalBackdrop.style.display = "flex";
}

modalOk.addEventListener("click", () => {
  modalBackdrop.style.display = "none";
});



/* =========================================================
   10. PAGE NAVIGATION
========================================================= */

const navBtns = document.querySelectorAll(".nav-btn");
const pages   = document.querySelectorAll(".page");

navBtns.forEach(btn =>
  btn.addEventListener("click", () => {

    pages.forEach(p => p.classList.remove("active"));
    document.getElementById(btn.dataset.target).classList.add("active");

    navBtns.forEach(n => n.classList.remove("active"));
    btn.classList.add("active");

    if (btn.dataset.target === "map") {
      // Ensure default tab (Zone Map) shows
      document.querySelectorAll(".map-tab").forEach(t => t.classList.remove("active"));
      document.querySelector(".map-tab[data-map='zoneMap']").classList.add("active");

      document.querySelectorAll(".map-panel").forEach(p => p.classList.remove("active"));
      document.getElementById("zoneMap").classList.add("active");
    }
  })
);
