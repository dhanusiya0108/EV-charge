const map = L.map('map').setView([13.0827, 80.2707], 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

let userLat, userLng;
let routingControl = null;
const listContainer = document.getElementById('station-list');

// 1. Function to fetch stations
async function fetchStations(lat, lng) {
    listContainer.innerHTML = '<p class="status-msg">Loading stations...</p>';
    const apiURL = `https://api.openchargemap.io/v3/poi/?output=json&latitude=${lat}&longitude=${lng}&distance=30&maxresults=15&compact=true&key=6ea51e7a-959c-48d3-9831-2856403c9b74`;

    try {
        const res = await fetch(apiURL);
        const data = await res.json();
        renderUI(data);
    } catch (e) {
        listContainer.innerHTML = '<p class="status-msg" style="color:#ff4444;">API Error. Using sample data...</p>';
        // Fallback data if API fails
        renderUI([{AddressInfo: {Title: "Sample Station 1", Latitude: lat+0.01, Longitude: lng+0.01, AddressLine1: "Near you"}}]);
    }
}

// 2. Render Markers and List
function renderUI(stations) {
    map.eachLayer(l => { if (l instanceof L.Marker && l.options.title !== "me") map.removeLayer(l); });
    listContainer.innerHTML = "";

    stations.forEach(s => {
        const lat = s.AddressInfo.Latitude;
        const lng = s.AddressInfo.Longitude;
        const title = s.AddressInfo.Title;

        L.marker([lat, lng]).addTo(map).bindPopup(title);

        const card = document.createElement('div');
        card.className = 'station-card';
        card.innerHTML = `
            <h4>${title}</h4>
            <p>${s.AddressInfo.AddressLine1 || 'Nearby'}</p>
            <button class="nav-btn" onclick="showRoute(${lat}, ${lng})">Show Route</button>
        `;
        listContainer.appendChild(card);
    });
}

// 3. Routing Logic (Map-kulla track panna)
function showRoute(destLat, destLng) {
    if (!userLat) {
        alert("Click 'Track My Location' first!");
        return;
    }

    // Remove old route
    if (routingControl) map.removeControl(routingControl);

    routingControl = L.Routing.control({
        waypoints: [
            L.latLng(userLat, userLng),
            L.latLng(destLat, destLng)
        ],
        lineOptions: { styles: [{ color: '#00ff88', weight: 5 }] },
        createMarker: function() { return null; } // Custom markers handled by us
    }).addTo(map);
}

// 4. Get User Location with Blue Marker
document.getElementById('locate-btn').addEventListener('click', () => {
    navigator.geolocation.getCurrentPosition(p => {
        userLat = p.coords.latitude;
        userLng = p.coords.longitude;

        map.setView([userLat, userLng], 14);

        // Blue dot for user
        L.circleMarker([userLat, userLng], {
            radius: 10, color: 'white', fillColor: '#007bff', fillOpacity: 1, weight: 3
        }).addTo(map).bindPopup("You are here", {title: "me"}).openPopup();

        fetchStations(userLat, userLng);
    }, () => alert("Enable GPS/Location access!"));
});

// 5. Search Function
document.getElementById('search-btn').addEventListener('click', async () => {
    const city = document.getElementById('city-input').value;
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${city}`);
    const data = await res.json();
    if(data.length > 0) {
        const { lat, lon } = data[0];
        map.setView([lat, lon], 12);
        fetchStations(lat, lon);
    }
});