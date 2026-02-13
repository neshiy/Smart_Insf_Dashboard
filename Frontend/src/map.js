import L from "leaflet";

const sriLankaBounds = L.latLngBounds([5.91, 79.52], [9.85, 81.93]);

// Hand-picked key cities and infrastructure/landmarks across Sri Lanka
// (approximate coordinates, good enough for a dashboard view)
const deviceLocations = [
	// Western / Colombo cluster
	{ name: "Colombo", type: "city", lat: 6.9271, lng: 79.8612 },
	{ name: "Dehiwala-Mount Lavinia", type: "city", lat: 6.8403, lng: 79.8650 },
	{ name: "Moratuwa", type: "city", lat: 6.7730, lng: 79.8816 },
	{ name: "Negombo", type: "city", lat: 7.2083, lng: 79.8358 },
	{ name: "Sri Jayawardenepura Kotte", type: "city", lat: 6.9022, lng: 79.9080 },
	{ name: "Kelaniya", type: "city", lat: 6.9553, lng: 79.9220 },
	{ name: "Panadura", type: "city", lat: 6.7132, lng: 79.9071 },
	{ name: "Wattala", type: "city", lat: 6.9890, lng: 79.8910 },
	// Central / Kandy & hill country
	{ name: "Kandy", type: "city", lat: 7.2906, lng: 80.6337 },
	{ name: "Peradeniya", type: "city", lat: 7.2723, lng: 80.5985 },
	{ name: "Nuwara Eliya", type: "city", lat: 6.9497, lng: 80.7891 },
	{ name: "Hatton", type: "town", lat: 6.8910, lng: 80.5973 },
	{ name: "Matale", type: "city", lat: 7.4675, lng: 80.6234 },
	{ name: "Sigiriya", type: "heritage", lat: 7.9570, lng: 80.7603 },
	// Northern / Jaffna & surrounds
	{ name: "Jaffna", type: "city", lat: 9.6615, lng: 80.0255 },
	{ name: "Kilinochchi", type: "town", lat: 9.3961, lng: 80.3982 },
	{ name: "Mullaitivu", type: "town", lat: 9.2671, lng: 80.8140 },
	{ name: "Vavuniya", type: "town", lat: 8.7500, lng: 80.5000 },
	{ name: "Point Pedro", type: "town", lat: 9.8167, lng: 80.2333 },
	{ name: "Chavakachcheri", type: "town", lat: 9.6613, lng: 80.1606 },
	// Eastern / coastal belt
	{ name: "Trincomalee", type: "city", lat: 8.5711, lng: 81.2335 },
	{ name: "Batticaloa", type: "city", lat: 7.7102, lng: 81.6924 },
	{ name: "Kalmunai", type: "town", lat: 7.4120, lng: 81.8300 },
	{ name: "Ampara", type: "town", lat: 7.2833, lng: 81.6667 },
	{ name: "Arugam Bay", type: "tourism", lat: 6.8390, lng: 81.8380 },
	{ name: "Kattankudy", type: "town", lat: 7.6833, lng: 81.7333 },
	// Uva province & hill country (🏔️ Uva Province)
	{ name: "Badulla", type: "city", lat: 6.9897, lng: 81.0562 },
	{ name: "Bandarawela", type: "town", lat: 6.8410, lng: 80.9870 },
	{ name: "Ella", type: "tourism", lat: 6.8667, lng: 81.0499 },
	{ name: "Monaragala", type: "town", lat: 6.8726, lng: 81.3459 },
	// North Central / North Western
	{ name: "Dambulla", type: "town", lat: 7.8544, lng: 80.6511 },
	{ name: "Kurunegala", type: "city", lat: 7.4863, lng: 80.3620 },
	{ name: "Puttalam", type: "town", lat: 8.0408, lng: 79.8389 },
	{ name: "Chilaw", type: "town", lat: 7.5765, lng: 79.7953 },
	{ name: "Kuliyapitiya", type: "town", lat: 7.4714, lng: 80.0469 },
	{ name: "Wennappuwa", type: "town", lat: 7.3042, lng: 79.8483 },
	// Ancient cities & junctions
	{ name: "Anuradhapura", type: "heritage", lat: 8.3114, lng: 80.4037 },
	{ name: "Polonnaruwa", type: "heritage", lat: 7.9396, lng: 81.0036 },
	{ name: "Habarana", type: "town", lat: 8.0417, lng: 80.7517 },
	{ name: "Kekirawa", type: "town", lat: 8.0400, lng: 80.6000 },
	// Sabaragamuwa & Kegalle
	{ name: "Ratnapura", type: "city", lat: 6.7050, lng: 80.3847 },
	{ name: "Embilipitiya", type: "town", lat: 6.3386, lng: 80.8487 },
	{ name: "Balangoda", type: "town", lat: 6.6638, lng: 80.7044 },
	{ name: "Kegalle", type: "town", lat: 7.2500, lng: 80.3500 },
	// Airports & ports
	{ name: "Bandaranaike International Airport", type: "airport", lat: 7.1808, lng: 79.8841 },
	{ name: "Mattala Rajapaksa International Airport", type: "airport", lat: 6.2845, lng: 81.1241 },
	{ name: "Colombo Port", type: "port", lat: 6.9470, lng: 79.8530 },
	{ name: "Port of Trincomalee", type: "port", lat: 8.5667, lng: 81.2333 },
	// Rail hubs & iconic sites
	{ name: "Colombo Fort Railway Station", type: "rail", lat: 6.9355, lng: 79.8487 },
	{ name: "Kandy Railway Station", type: "rail", lat: 7.2903, lng: 80.6368 },
	{ name: "Galle Fort", type: "heritage", lat: 6.0260, lng: 80.2170 },
	{ name: "Lotus Tower", type: "landmark", lat: 6.9397, lng: 79.8560 },
	{ name: "Independence Memorial Hall", type: "landmark", lat: 6.9064, lng: 79.8683 },
	{ name: "Temple of the Sacred Tooth Relic", type: "landmark", lat: 7.2936, lng: 80.6413 },
	{ name: "Nine Arches Bridge", type: "landmark", lat: 6.8761, lng: 81.0606 },
	// National parks & wildlife
	{ name: "Yala National Park", type: "park", lat: 6.3610, lng: 81.5210 },
	{ name: "Udawalawa National Park", type: "park", lat: 6.4769, lng: 80.8987 },
	{ name: "Minneriya National Park", type: "park", lat: 8.0458, lng: 80.8206 },
	{ name: "Pinnawala Elephant Orphanage", type: "wildlife", lat: 7.3058, lng: 80.3845 },
];

export const initSriLankaMap = (container) => {
	if (!container) {
		return null;
	}

	const map = L.map(container, {
		zoomControl: true,
		attributionControl: false,
		dragging: true,
		scrollWheelZoom: true,
		doubleClickZoom: true,
		boxZoom: true,
		keyboard: true,
		maxBounds: sriLankaBounds,
		maxBoundsViscosity: 1,
		minZoom: 7,
		maxZoom: 10,
	});

	L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
		maxZoom: 19,
		attribution:
			"&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>",
	}).addTo(map);

	map.fitBounds(sriLankaBounds, { padding: [20, 20] });

	// Fixed device markers for key cities and infrastructure
	const statusColors = {
		city: "#22c55e",
		town: "#16a34a",
		airport: "#0ea5e9",
		port: "#6366f1",
		rail: "#f97316",
		heritage: "#eab308",
		landmark: "#8b5cf6",
		park: "#22c55e",
		wildlife: "#84cc16",
		tourism: "#f97316",
		default: "#22c55e",
	};

	deviceLocations.forEach((location) => {
		const color = statusColors[location.type] || statusColors.default;
		L.circleMarker([location.lat, location.lng], {
			radius: 5,
			color,
			fillColor: color,
			fillOpacity: 0.9,
			weight: 1,
		})
			.addTo(map)
			.bindTooltip(location.name, {
				permanent: false,
				direction: "top",
			});
	});

	return map;
};
