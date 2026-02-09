import L from "leaflet";

const sriLankaBounds = L.latLngBounds(
	[5.91, 79.52],
	[9.85, 81.93]
);

export const initSriLankaMap = (container) => {
	if (!container) {
		return null;
	}

	const map = L.map(container, {
		zoomControl: false,
		attributionControl: false,
		dragging: true,
		scrollWheelZoom: false,
		doubleClickZoom: false,
		boxZoom: false,
		keyboard: false,
		maxBounds: sriLankaBounds,
		maxBoundsViscosity: 1,
		minZoom: 7,
		maxZoom: 7,
	});

	L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
		maxZoom: 19,
		attribution:
			"&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>",
	}).addTo(map);

	map.fitBounds(sriLankaBounds, { padding: [20, 20] });

	return map;
};
