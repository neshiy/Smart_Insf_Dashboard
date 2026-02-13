import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import "./App.css";
import { initSriLankaMap } from "./map";

const SEED_API_URL = "http://localhost:5000/api/devices";
const deviceTypeLabels = {
	light: "Light Board",
	cctv: "CCTV",
	solar: "Solar",
};
const deviceTypeGroups = {
	light: { name: "Light Boards", icon: "💡" },
	cctv: { name: "CCTV Cameras", icon: "📷" },
	solar: { name: "Solar Sensors", icon: "☀️" },
};

const toNumber = (value) => {
	const parsed = Number(value);
	return Number.isNaN(parsed) ? 0 : parsed;
};

const average = (values) => {
	if (!values.length) {
		return 0;
	}
	return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const buildOverviewCards = (seed) => {
	const devices = seed.devices || [];
	const totals = devices.length;
	const online = devices.filter((device) => device.status === "online").length;
	const offline = devices.filter((device) => device.status === "offline").length;
	const temperatures = devices.map((device) => toNumber(device.temperature));
	const batteryLevels = devices.map((device) =>
		toNumber(device.metrics?.batteryLevel)
	);
	const energyUsage = devices.map((device) =>
		toNumber(device.metrics?.energyUsage)
	);
	const uptime = devices.map((device) => toNumber(device.uptime));

	return [
		{ label: "Total Devices", value: String(totals) },
		{ label: "Online Devices", value: String(online), icon: "🟢" },
		{ label: "Offline Devices", value: String(offline), icon: "🔴" },
		{ label: "Critical Alerts", value: String((seed.alerts || []).length), icon: "⚠️" },
		{
			label: "Average Temperature",
			value: `${average(temperatures).toFixed(1)}°C`,
			icon: "🌡️",
		},
		{
			label: "Average Battery",
			value: `${average(batteryLevels).toFixed(0)}%`,
			icon: "🔋",
		},
		{
			label: "Total Energy Usage",
			value: `${energyUsage.reduce((sum, value) => sum + value, 0).toFixed(1)} kWh`,
			icon: "⚡",
		},
		{
			label: "Average Uptime",
			value: `${average(uptime).toFixed(1)}%`,
			icon: "⏱️",
		},
	];
};

const buildDeviceTypes = (seed) => {
	const devices = seed.devices || [];
	return Object.keys(deviceTypeGroups).map((type) => {
		const typeDevices = devices.filter((device) => device.type === type);
		const total = typeDevices.length;
		const online = typeDevices.filter((device) => device.status === "online").length;
		const offline = typeDevices.filter((device) => device.status === "offline").length;
		const onlinePct = total ? Math.round((online / total) * 100) : 0;

		return {
			name: deviceTypeGroups[type].name,
			icon: deviceTypeGroups[type].icon,
			total,
			onlinePct,
			offline,
		};
	});
};

const buildRegions = (seed) => {
	const regions = seed.regions || [];
	const devices = seed.devices || [];

	// Support both regionId-based and region-string-based data
	return regions.map((region) => {
		const regionDevices = devices.filter(
			(device) => device.regionId === region.id || device.region === region.name
		);
		const online = regionDevices.filter(
			(device) => device.status === "online"
		).length;
		const onlinePct = regionDevices.length
			? Math.round((online / regionDevices.length) * 100)
			: 0;
		const energy = regionDevices
			.reduce((sum, device) => sum + toNumber(device.metrics?.energyUsage), 0)
			.toFixed(1);

		return {
			name: region.name,
			devices: regionDevices.length,
			onlinePct,
			energy: `${energy} kWh`,
		};
	});
};

const buildAlertSummary = (seed) => {
	const alerts = seed.alerts || [];
	const total = alerts.length;
	const critical = alerts.filter((alert) => alert.severity === "critical").length;
	return [
		{ label: "Total Alerts", value: String(total), trend: "—", tone: "neutral" },
		{ label: "Critical Alerts", value: String(critical), trend: "—", tone: "critical", icon: "🔴" },
		{ label: "Warning Alerts", value: "0", trend: "—", tone: "warning", icon: "🟠" },
		{ label: "Resolved Alerts", value: "0", trend: "—", tone: "resolved", icon: "🟢" },
		{ label: "Avg Resolution Time", value: "—", trend: "—", tone: "neutral", icon: "⏱️" },
	];
};

const buildAlertRows = (seed) => {
	const devices = seed.devices || [];
	const regions = seed.regions || [];
	const deviceMap = new Map(devices.map((device) => [device.id, device]));
	const regionMap = new Map(regions.map((region) => [region.id, region.name]));

	return (seed.alerts || []).map((alert, index) => {
		const device = deviceMap.get(alert.deviceId);
		const regionName = device
			? (device.region || regionMap.get(device.regionId) || "Unknown")
			: "Unknown";
		const deviceType = device ? deviceTypeLabels[device.type] || device.type : "Unknown";
		const severity = alert.severity
			? alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)
			: "Info";
		const ts = alert.createdAt || alert.timestamp || null;

		return {
			id: `A-${String(index + 1).padStart(4, "0")}`,
			severity,
			device: device?.name || alert.deviceId,
			deviceType,
			message: alert.message,
			region: regionName,
			time: ts ? new Date(ts).toLocaleTimeString() : "—",
			createdAt: ts,
			status: "Open",
		};
	});
};

const buildAlertFeed = (seed, limit = 5) => {
	const alerts = [...(seed.alerts || [])].sort(
		(a, b) => new Date(b.createdAt || b.timestamp || 0) - new Date(a.createdAt || a.timestamp || 0)
	);

	return alerts.slice(0, limit).map((alert, index) => {
		const ts = alert.createdAt || alert.timestamp || null;
		return {
			id: `F-${String(index + 1).padStart(2, "0")}`,
			message: alert.message,
			time: ts ? new Date(ts).toLocaleTimeString() : "—",
		};
	});
};

const buildStatusBreakdown = (seed) => {
	const devices = seed.devices || [];
	const total = devices.length || 1;
	const online = devices.filter((device) => device.status === "online").length;
	const offline = devices.filter((device) => device.status === "offline").length;
	const maintenance = devices.filter(
		(device) => device.status === "maintenance"
	).length;

	return {
		onlinePct: Math.round((online / total) * 100),
		offlinePct: Math.round((offline / total) * 100),
		maintenancePct: Math.round((maintenance / total) * 100),
	};
};

const buildSeriesFromDevices = (devices, bucketCount = 8) => {
	const buckets = Array.from({ length: bucketCount }, () => ({
		energy: 0,
		temp: 0,
		battery: 0,
		count: 0,
	}));

	devices.forEach((device, index) => {
		const bucket = buckets[index % bucketCount];
		bucket.energy += toNumber(device.metrics?.energyUsage);
		bucket.temp += toNumber(device.temperature);
		bucket.battery += toNumber(device.metrics?.batteryLevel);
		bucket.count += 1;
	});

	return buckets.map((bucket) => {
		if (!bucket.count) {
			return { energy: 0, temp: 0, battery: 0 };
		}
		return {
			energy: bucket.energy / bucket.count,
			temp: bucket.temp / bucket.count,
			battery: bucket.battery / bucket.count,
		};
	});
};

const buildChartSeries = (seed, energyGroup, bucketCount = 8) => {
	const devices = seed.devices || [];
	let scopedDevices = devices;

	if (energyGroup === "Light Boards") {
		scopedDevices = devices.filter((device) => device.type === "light");
	} else if (energyGroup === "Solar Sensors") {
		scopedDevices = devices.filter((device) => device.type === "solar");
	}

	const series = buildSeriesFromDevices(scopedDevices, bucketCount);
	const energy = series.map((point) => point.energy);
	const energyBaseline = energy.map((value) => value * 0.75);
	const temperature = series.map((point) => point.temp);
	const battery = series.map((point) => point.battery);

	return { energy, energyBaseline, temperature, battery };
};

const buildUptimeBars = (seed) => {
	const devices = seed.devices || [];
	const typeGroups = ["light", "cctv", "solar"];
	const values = typeGroups.map((type) => {
		const typeDevices = devices.filter((device) => device.type === type);
		const uptimes = typeDevices.map((device) => toNumber(device.uptime));
		return average(uptimes);
	});
	const allUptime = average(devices.map((device) => toNumber(device.uptime)));
	const downtime = Math.max(0, 100 - allUptime);

	return [values[0] || 0, values[1] || 0, values[2] || 0, downtime];
};

const buildBarRects = (values) => {
	const xPositions = [30, 110, 190, 270];
	const baseY = 120;
	const maxHeight = 100;

	return values.map((value, index) => {
		const height = Math.max(12, (Math.min(value, 100) / 100) * maxHeight);
		return {
			x: xPositions[index] || 30,
			y: baseY - height,
			height,
		};
	});
};

const getBucketCountForEnergyRange = (range) =>
	range === "7d" ? 14 : 8;

const getBucketCountForHealthRange = (range) =>
	range === "Last day" ? 12 : 8;

const seriesToPath = (series, width = 360, height = 140, padding = 10) => {
	if (!series.length) {
		return "";
	}

	const min = Math.min(...series);
	const max = Math.max(...series);
	const range = max - min || 1;
	const step = (width - padding * 2) / (series.length - 1);

	return series
		.map((value, index) => {
			const x = padding + index * step;
			const y = height - padding - ((value - min) / range) * (height - padding * 2);
			return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
		})
		.join(" ");
};

const buildAlertTrendSeries = (alerts, timeRange) => {
	const now = Date.now();
	const ranges = {
		"Last 1h": { ms: 60 * 60 * 1000, buckets: 8 },
		"24h": { ms: 24 * 60 * 60 * 1000, buckets: 12 },
		"7d": { ms: 7 * 24 * 60 * 60 * 1000, buckets: 14 },
	};
	const range = ranges[timeRange] || ranges["24h"];
	const start = now - range.ms;
	const series = Array.from({ length: range.buckets }, () => 0);
	const severityCounts = {
		Critical: 0,
		Warning: 0,
		Info: 0,
		Resolved: 0,
	};

	alerts.forEach((alert) => {
		const createdAt = alert.createdAt ? new Date(alert.createdAt).getTime() : now;
		if (createdAt < start) {
			return;
		}
		const normalizedSeverity =
			alert.severity?.charAt(0).toUpperCase() + alert.severity?.slice(1);
		if (severityCounts[normalizedSeverity] !== undefined) {
			severityCounts[normalizedSeverity] += 1;
		}
		if (alert.status === "Resolved") {
			severityCounts.Resolved += 1;
		}
		const index = Math.min(
			range.buckets - 1,
			Math.max(0, Math.floor(((createdAt - start) / range.ms) * range.buckets))
		);
		series[index] += 1;
	});

	return { severityCounts, series };
};

const buildAlertBarRects = (severityCounts) => {
	const values = [
		severityCounts.Critical,
		severityCounts.Warning,
		severityCounts.Info,
		severityCounts.Resolved,
	];
	const max = Math.max(...values, 1);
	const xPositions = [30, 110, 190, 270];
	const baseY = 130;
	const maxHeight = 90;

	return values.map((value, index) => {
		const height = Math.max(12, (value / max) * maxHeight);
		return {
			x: xPositions[index],
			y: baseY - height,
			height,
		};
	});
};

const formatStatusLabel = (value) => {
	if (!value) {
		return "Unknown";
	}
	return value.charAt(0).toUpperCase() + value.slice(1);
};

const buildRecentAlerts = (seed, limit = 5) => {
	const devices = seed.devices || [];
	const deviceMap = new Map(devices.map((device) => [device.id, device]));
	const alerts = [...(seed.alerts || [])].sort(
		(a, b) => new Date(b.createdAt || b.timestamp || 0) - new Date(a.createdAt || a.timestamp || 0)
	);

	return alerts.slice(0, limit).map((alert) => {
		const device = deviceMap.get(alert.deviceId);
		const ts = alert.createdAt || alert.timestamp || null;
		return {
			device: device?.name || alert.deviceId,
			severity: alert.severity
				? alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)
				: "Info",
			message: alert.message,
			time: ts ? new Date(ts).toLocaleTimeString() : "—",
		};
	});
};

const pages = [
	{
		id: "dashboard",
		name: "Dashboard",
		title: "Dashboard Overview",
		subtitle: "Monitor all the devices",
		icon: "/assets/home-sb.png",
	},
	{
		id: "alerts",
		name: "Alerts",
		title: "Alerts Center",
		subtitle: "Review urgent notifications",
		icon: "/assets/noti-sidebar.png",
	},
	{
		id: "control",
		name: "Control",
		title: "Control Room",
		subtitle: "Adjust live operations",
		icon: "/assets/control-sb.png",
	},
	{
		id: "reports",
		name: "Reports",
		title: "Reports Hub",
		subtitle: "Summaries and exports",
		icon: "/assets/report-sb.png",
	},
	{
		id: "light-boards",
		name: "Light Boards",
		title: "Light Boards",
		subtitle: "Control lighting schedules",
		icon: "/assets/light-sb.png",
	},
	{
		id: "cctv-cameras",
		name: "CCTV Cameras",
		title: "CCTV Cameras",
		subtitle: "Live camera overview",
		icon: "/assets/cctv-sb.png",
	},
	{
		id: "solar-sensors",
		name: "Solar Sensors",
		title: "Solar Sensors",
		subtitle: "Track solar input",
		icon: "/assets/solar-sb.png",
	},
	{
		id: "region-analytics",
		name: "Region Analytics",
		title: "Region Analytics",
		subtitle: "Compare regional trends",
		icon: "/assets/region-sb.png",
	},
];

function App() {
	const [activePage, setActivePage] = useState(pages[0]);
	const [activeSubpage, setActiveSubpage] = useState(null);
	const [collapsed, setCollapsed] = useState(false);
	const [expandedPages, setExpandedPages] = useState({
		"light-boards": true,
	});
	const [energyRange, setEnergyRange] = useState("24h");
	const [energyGroup, setEnergyGroup] = useState("All devices");
	const [healthRange, setHealthRange] = useState("Last hour");
	const mapRef = useRef(null);
	const mapInstanceRef = useRef(null);
	const [selectedAlert, setSelectedAlert] = useState(null);
	const [alertStatusOverrides, setAlertStatusOverrides] = useState({});
	const [alertFilters, setAlertFilters] = useState({
		severity: "All",
		deviceType: "All",
		region: "All",
		status: "All",
		timeRange: "24h",
	});
	const [autoRefresh, setAutoRefresh] = useState(true);
	const [selectedControlDevice, setSelectedControlDevice] = useState(null);
	const [confirmAction, setConfirmAction] = useState(null);
	const [reportRange, setReportRange] = useState("30d");
	const [reportType, setReportType] = useState("All Devices");
	const [reportRegion, setReportRegion] = useState("All Regions");
	const [lightBoardRange, setLightBoardRange] = useState("24h");
	const [selectedLightBoard, setSelectedLightBoard] = useState(null);
	const [lightBoardConfirmAction, setLightBoardConfirmAction] = useState(null);
	const [privacyMode, setPrivacyMode] = useState(false);
	const [cctvGrid, setCctvGrid] = useState("grid-5x5");
	const [selectedCamera, setSelectedCamera] = useState(null);
	const [cctvConfirmAction, setCctvConfirmAction] = useState(null);
	const [solarRange, setSolarRange] = useState("24h");
	const [selectedSolarSensor, setSelectedSolarSensor] = useState(null);
	const [selectedRegion, setSelectedRegion] = useState(null);
	const [isUserPanelOpen, setIsUserPanelOpen] = useState(false);
	const [seedData, setSeedData] = useState(null);
	const [seedError, setSeedError] = useState(null);
	const [lastSeedAt, setLastSeedAt] = useState(null);

	useEffect(() => {
		let isActive = true;
		const loadSeed = async () => {
			try {
				const response = await fetch(SEED_API_URL);
				if (!response.ok) {
					throw new Error(`Seed fetch failed: ${response.status}`);
				}
				const data = await response.json();
				if (!isActive) {
					return;
				}
				setSeedData(data);
				setSeedError(null);
				setLastSeedAt(new Date());
			} catch (error) {
				if (!isActive) {
					return;
				}
				setSeedError(error.message);
			}
		};

		loadSeed();

		if (!autoRefresh) {
			return () => {
				isActive = false;
			};
		}

		const interval = setInterval(loadSeed, 5000);
		return () => {
			isActive = false;
			clearInterval(interval);
		};
	}, [autoRefresh]);
	const overviewCards = seedData
		? buildOverviewCards(seedData)
		: [
				{ label: "Total Devices", value: "128" },
				{ label: "Online Devices", value: "102", icon: "🟢" },
				{ label: "Offline Devices", value: "26", icon: "🔴" },
				{ label: "Critical Alerts", value: "5", icon: "⚠️" },
				{ label: "Average Temperature", value: "28.4°C", icon: "🌡️" },
				{ label: "Average Battery", value: "76%", icon: "🔋" },
				{ label: "Total Energy Usage", value: "42.7 kWh", icon: "⚡" },
				{ label: "Average Uptime", value: "96.2%", icon: "⏱️" },
		  ];
	const deviceTypes = seedData
		? buildDeviceTypes(seedData)
		: [
				{ name: "Light Boards", icon: "💡", total: 64, onlinePct: 92, offline: 5 },
				{ name: "CCTV Cameras", icon: "📷", total: 38, onlinePct: 88, offline: 4 },
				{ name: "Solar Sensors", icon: "☀️", total: 26, onlinePct: 96, offline: 1 },
		  ];
	const recentAlerts = seedData
		? buildRecentAlerts(seedData)
		: [
				{
					device: "LB-44 North Gate",
					severity: "Critical",
					message: "Voltage spike detected",
					time: "2 min ago",
				},
				{
					device: "CCTV-12 Dock",
					severity: "Warning",
					message: "Firmware pending update",
					time: "9 min ago",
				},
				{
					device: "Solar-07 West",
					severity: "Critical",
					message: "Battery below threshold",
					time: "18 min ago",
				},
				{
					device: "LB-18 Main Ave",
					severity: "Info",
					message: "Reconnected after reset",
					time: "26 min ago",
				},
				{
					device: "CCTV-03 Entrance",
					severity: "Warning",
					message: "Lens obstruction detected",
					time: "41 min ago",
				},
		  ];
	const regions = seedData
		? buildRegions(seedData)
		: [
				{ name: "Colombo", devices: 48, onlinePct: 94, energy: "12.4 kWh" },
				{ name: "Kandy", devices: 32, onlinePct: 89, energy: "9.1 kWh" },
				{ name: "Galle", devices: 24, onlinePct: 92, energy: "7.6 kWh" },
				{ name: "Jaffna", devices: 24, onlinePct: 86, energy: "6.8 kWh" },
		  ];
	const alertSummary = seedData
		? buildAlertSummary(seedData)
		: [
				{ label: "Total Alerts", value: "128", trend: "↑ 6%", tone: "neutral" },
				{ label: "Critical Alerts", value: "14", trend: "↑ 2%", tone: "critical", icon: "🔴" },
				{ label: "Warning Alerts", value: "36", trend: "↓ 4%", tone: "warning", icon: "🟠" },
				{ label: "Resolved Alerts", value: "78", trend: "↑ 8%", tone: "resolved", icon: "🟢" },
				{ label: "Avg Resolution Time", value: "18m", trend: "↓ 12%", tone: "neutral", icon: "⏱️" },
		  ];
	const alertRows = seedData
		? buildAlertRows(seedData)
		: [
				{
					id: "A-1023",
					severity: "Critical",
					device: "LB-44 North Gate",
					deviceType: "Light Board",
					message: "Voltage spike detected",
					region: "Colombo",
					time: "2 min ago",
					status: "Open",
				},
				{
					id: "A-1022",
					severity: "Warning",
					device: "CCTV-12 Dock",
					deviceType: "CCTV",
					message: "Firmware pending update",
					region: "Galle",
					time: "9 min ago",
					status: "Open",
				},
				{
					id: "A-1021",
					severity: "Critical",
					device: "Solar-07 West",
					deviceType: "Solar",
					message: "Battery below threshold",
					region: "Kandy",
					time: "18 min ago",
					status: "Open",
				},
				{
					id: "A-1020",
					severity: "Info",
					device: "LB-18 Main Ave",
					deviceType: "Light Board",
					message: "Reconnected after reset",
					region: "Colombo",
					time: "26 min ago",
					status: "Resolved",
				},
				{
					id: "A-1019",
					severity: "Warning",
					device: "CCTV-03 Entrance",
					deviceType: "CCTV",
					message: "Lens obstruction detected",
					region: "Jaffna",
					time: "41 min ago",
					status: "Open",
				},
		  ];
	const alertRules = [
		{ rule: "Temp > 70°C", severity: "WARNING" },
		{ rule: "Offline > 10 min", severity: "CRITICAL" },
		{ rule: "Battery < 20%", severity: "WARNING" },
	];
	const alertFeed = seedData
		? buildAlertFeed(seedData)
		: [
				{ id: "F-01", message: "LB-22 flicker detected", time: "Just now" },
				{ id: "F-02", message: "Solar-03 output drop", time: "1 min ago" },
				{ id: "F-03", message: "CCTV-09 stream delay", time: "4 min ago" },
				{ id: "F-04", message: "LB-05 offline", time: "7 min ago" },
				{ id: "F-05", message: "Solar-11 temp spike", time: "11 min ago" },
		  ];
	const statusBreakdown = seedData
		? buildStatusBreakdown(seedData)
		: { onlinePct: 79, offlinePct: 16, maintenancePct: 5 };
	const energyBucketCount = getBucketCountForEnergyRange(energyRange);
	const healthBucketCount = getBucketCountForHealthRange(healthRange);
	const energySeries = seedData
		? buildChartSeries(seedData, energyGroup, energyBucketCount)
		: null;
	const healthSeries = seedData
		? buildChartSeries(seedData, energyGroup, healthBucketCount)
		: null;
	const energyPath = energySeries
		? seriesToPath(energySeries.energy)
		: "M10 120 L60 90 L110 100 L160 70 L210 78 L260 50 L310 60 L350 38";
	const energyBaselinePath = energySeries
		? seriesToPath(energySeries.energyBaseline)
		: "M10 120 L60 105 L110 110 L160 90 L210 100 L260 80 L310 90 L350 70";
	const temperaturePath = healthSeries
		? seriesToPath(healthSeries.temperature)
		: "M10 95 L60 88 L110 80 L160 85 L210 70 L260 74 L310 60 L350 58";
	const batteryPath = healthSeries
		? seriesToPath(healthSeries.battery)
		: "M10 120 L60 110 L110 105 L160 100 L210 92 L260 90 L310 86 L350 78";
	const uptimeBars = seedData
		? buildBarRects(buildUptimeBars(seedData))
		: buildBarRects([90, 70, 100, 40]);
	const lastUpdatedLabel = lastSeedAt
		? lastSeedAt.toLocaleTimeString()
		: seedError
			? "Sync error"
			: "—";
	const alertRowsWithStatus = alertRows.map((alert) => ({
		...alert,
		status: alertStatusOverrides[alert.id] || alert.status,
	}));
	const selectedAlertStatus = selectedAlert
		? alertStatusOverrides[selectedAlert.id] || selectedAlert.status
		: null;
	const alertSeverityOptions = ["All", "Critical", "Warning", "Info"];
	const alertDeviceTypeOptions = ["All", "Light", "CCTV", "Solar"];
	const regionOptions = [
		"All",
		...Array.from(new Set(regions.map((region) => region.name))),
	];
	const alertStatusOptions = ["All", "Open", "Resolved"];
	const alertTimeOptions = ["Last 1h", "24h", "7d"];

	const filteredAlertRows = alertRowsWithStatus.filter((alert) => {
		if (
			alertFilters.severity !== "All" &&
			alert.severity !== alertFilters.severity
		) {
			return false;
		}
		if (alertFilters.deviceType !== "All") {
			const normalizedDeviceType = alert.deviceType.toLowerCase();
			const filterValue = alertFilters.deviceType.toLowerCase();
			if (!normalizedDeviceType.includes(filterValue)) {
				return false;
			}
		}
		if (alertFilters.region !== "All" && alert.region !== alertFilters.region) {
			return false;
		}
		if (alertFilters.status !== "All" && alert.status !== alertFilters.status) {
			return false;
		}
		if (alertFilters.timeRange !== "All") {
			const createdAt = alert.createdAt
				? new Date(alert.createdAt).getTime()
				: null;
			if (createdAt) {
				const now = Date.now();
				const ranges = {
					"Last 1h": 60 * 60 * 1000,
					"24h": 24 * 60 * 60 * 1000,
					"7d": 7 * 24 * 60 * 60 * 1000,
				};
				const range = ranges[alertFilters.timeRange] || ranges["24h"];
				if (createdAt < now - range) {
					return false;
				}
			}
		}
		return true;
	});

	const alertTrend = buildAlertTrendSeries(
		filteredAlertRows,
		alertFilters.timeRange
	);
	const alertBarRects = buildAlertBarRects(alertTrend.severityCounts);
	const alertTrendPath = alertTrend.series.length
		? seriesToPath(alertTrend.series)
		: "M10 110 L60 92 L110 96 L160 70 L210 78 L260 62 L310 75 L350 50";
	const controlSummary = [
		{
			label: "Total Devices",
			value: "128",
			icon: "⚙️",
			meta: "15 under monitoring",
			tone: "neutral",
		},
		{
			label: "Devices Online",
			value: "102",
			icon: "🟢",
			meta: "2 need action",
			tone: "success",
		},
		{
			label: "Devices Offline",
			value: "26",
			icon: "🔴",
			meta: "4 critical",
			tone: "danger",
		},
		{
			label: "Pending Maintenance",
			value: "9",
			icon: "🛠️",
			meta: "3 overdue",
			tone: "warning",
		},
		{
			label: "Active Agents",
			value: "7",
			icon: "🧑‍💻",
			meta: "All stable",
			tone: "neutral",
		},
	];
	const controlDevices = [
		{
			id: "D-102",
			name: "LB-44 North Gate",
			type: "Light",
			region: "Colombo",
			status: "Online",
			agent: "Connected",
			maintenance: "Scheduled",
			lastCommand: "Restart",
		},
		{
			id: "D-108",
			name: "CCTV-12 Dock",
			type: "CCTV",
			region: "Galle",
			status: "Online",
			agent: "Connected",
			maintenance: "None",
			lastCommand: "Reconnect agent",
		},
		{
			id: "D-114",
			name: "Solar-07 West",
			type: "Solar",
			region: "Kandy",
			status: "Offline",
			agent: "Lost",
			maintenance: "Overdue",
			lastCommand: "Disable",
		},
		{
			id: "D-118",
			name: "LB-18 Main Ave",
			type: "Light",
			region: "Colombo",
			status: "Online",
			agent: "Connected",
			maintenance: "None",
			lastCommand: "Push firmware",
		},
	];
	const commandStatus = [
		{ id: "C-22", status: "In progress", device: "LB-44", time: "1 min ago" },
		{ id: "C-21", status: "Success", device: "CCTV-12", time: "6 min ago" },
		{ id: "C-20", status: "Failed", device: "Solar-07", time: "12 min ago" },
	];
	const maintenanceSchedule = [
		{ id: "M-14", device: "Solar-07", tech: "Dilan", time: "Today 16:00", status: "Overdue" },
		{ id: "M-13", device: "LB-44", tech: "Anya", time: "Tomorrow 10:00", status: "Scheduled" },
		{ id: "M-12", device: "CCTV-12", tech: "Ravi", time: "Feb 12 14:00", status: "Completed" },
	];
	const firmwareInfo = [
		{ type: "Light", current: "v3.4.2", latest: "v3.5.0" },
		{ type: "CCTV", current: "v2.8.1", latest: "v2.8.1" },
		{ type: "Solar", current: "v4.1.0", latest: "v4.2.0" },
	];
	const agentPanel = [
		{ id: "AG-01", devices: 18, heartbeat: "12s ago", status: "Healthy" },
		{ id: "AG-02", devices: 22, heartbeat: "20s ago", status: "Healthy" },
		{ id: "AG-03", devices: 16, heartbeat: "1m ago", status: "Degraded" },
	];
	const controlLogs = [
		{ id: "L-01", time: "2 min ago", user: "Eco Admin", action: "Restart", target: "LB-44", result: "Success" },
		{ id: "L-02", time: "9 min ago", user: "Eco Admin", action: "Reconnect agent", target: "CCTV-12", result: "Success" },
		{ id: "L-03", time: "15 min ago", user: "Eco Admin", action: "Disable device", target: "Solar-07", result: "Failed" },
	];
	const reportKpis = [
		{ label: "Average Uptime %", value: "96.4%", delta: "+1.2%", trend: "up" },
		{ label: "Total Downtime (hrs)", value: "42.8", delta: "-8.5%", trend: "down" },
		{ label: "Total Energy Consumed", value: "1,284 kWh", delta: "+3.1%", trend: "up" },
		{ label: "Avg Battery Drain Rate", value: "2.6%/hr", delta: "-0.4%", trend: "down" },
		{ label: "Avg Operating Temperature", value: "31.2°C", delta: "+0.6%", trend: "up" },
		{ label: "Alerts Generated", value: "214", delta: "-5.2%", trend: "down" },
	];
	const performanceRows = [
		{
			id: "LB-44",
			type: "Light Board",
			region: "Colombo",
			uptime: "98.4%",
			downtime: "3.2",
			alerts: 6,
			temp: "29°C",
			energy: "42 kWh",
			maintenance: 1,
		},
		{
			id: "CCTV-12",
			type: "CCTV",
			region: "Galle",
			uptime: "95.1%",
			downtime: "6.4",
			alerts: 4,
			temp: "33°C",
			energy: "28 kWh",
			maintenance: 2,
		},
		{
			id: "Solar-07",
			type: "Solar",
			region: "Kandy",
			uptime: "92.6%",
			downtime: "8.7",
			alerts: 8,
			temp: "36°C",
			energy: "61 kWh",
			maintenance: 3,
		},
	];
	const maintenanceHistory = [
		{ id: "MR-12", device: "LB-44", type: "Calibration", tech: "Anya", duration: "1h", cost: "$120", result: "Success" },
		{ id: "MR-11", device: "CCTV-12", type: "Lens swap", tech: "Ravi", duration: "2h", cost: "$180", result: "Success" },
		{ id: "MR-10", device: "Solar-07", type: "Battery swap", tech: "Dilan", duration: "3h", cost: "$340", result: "Partial" },
	];
	const agentReport = [
		{ id: "AG-01", uptime: "99.1%", devices: 18, success: "98%", heartbeat: 2 },
		{ id: "AG-02", uptime: "97.8%", devices: 22, success: "96%", heartbeat: 4 },
		{ id: "AG-03", uptime: "95.4%", devices: 16, success: "92%", heartbeat: 8 },
	];
	const lightBoardSummary = [
		{ label: "Total Light Boards", value: "128", icon: "💡", tone: "neutral" },
		{ label: "Online Boards", value: "102", icon: "🟢", tone: "success" },
		{ label: "Offline Boards", value: "26", icon: "🔴", tone: "danger" },
		{ label: "Under Maintenance", value: "9", icon: "🛠️", tone: "warning" },
		{ label: "Critical Alerts", value: "5", icon: "⚠️", tone: "danger" },
		{ label: "Avg Uptime", value: "96.2%", icon: "⏱️", tone: "neutral" },
		{ label: "Total Energy", value: "412 kWh", icon: "⚡", tone: "neutral" },
		{ label: "Estimated Cost", value: "$1,284", icon: "💵", tone: "neutral" },
	];
	const lightBoardDevices = [
		{
			id: "LB-44",
			name: "North Gate",
			region: "Colombo",
			status: "Online",
			brightness: 78,
			temperature: "31°C",
			power: "Grid",
			energy: "12.8",
			uptime: "98.4%",
			ping: "12s ago",
			maintenance: "None",
			alerts: 1,
		},
		{
			id: "LB-52",
			name: "Harbor Rd",
			region: "Galle",
			status: "Offline",
			brightness: 0,
			temperature: "29°C",
			power: "Solar",
			energy: "9.4",
			uptime: "91.7%",
			ping: "18m ago",
			maintenance: "Scheduled",
			alerts: 3,
		},
		{
			id: "LB-18",
			name: "Main Ave",
			region: "Colombo",
			status: "Online",
			brightness: 64,
			temperature: "30°C",
			power: "Hybrid",
			energy: "14.1",
			uptime: "97.1%",
			ping: "25s ago",
			maintenance: "None",
			alerts: 0,
		},
		{
			id: "LB-77",
			name: "Kandy East",
			region: "Kandy",
			status: "Warning",
			brightness: 52,
			temperature: "38°C",
			power: "Grid",
			energy: "18.3",
			uptime: "93.4%",
			ping: "2m ago",
			maintenance: "Due",
			alerts: 2,
		},
	];
	const lightBoardMaintenance = [
		{ id: "MT-01", device: "LB-52", issue: "Power failure", priority: "High", tech: "Ravi", eta: "Today 18:00", status: "Scheduled" },
		{ id: "MT-02", device: "LB-77", issue: "Overheating", priority: "Medium", tech: "Anya", eta: "Tomorrow 10:00", status: "Due" },
		{ id: "MT-03", device: "LB-44", issue: "Lens cleaning", priority: "Low", tech: "Dilan", eta: "Feb 13", status: "Completed" },
	];
	const lightBoardAlerts = [
		{ id: "LA-01", issue: "Overheating", severity: "Critical", device: "LB-77", time: "6 min ago" },
		{ id: "LA-02", issue: "Power failure", severity: "Warning", device: "LB-52", time: "22 min ago" },
		{ id: "LA-03", issue: "Agent offline", severity: "Warning", device: "LB-52", time: "1h ago" },
	];
	const lightBoardRules = [
		"Auto dim at midnight",
		"Auto shutdown if overheating",
		"Alert if offline > 10 minutes",
		"Energy spike detection",
	];
	const lightBoardLogs = [
		{ id: "LG-01", time: "02:12", event: "Brightness set to 80%", result: "Success" },
		{ id: "LG-02", time: "01:48", event: "Power switched to solar", result: "Success" },
		{ id: "LG-03", time: "00:32", event: "Agent restart", result: "Failed" },
	];
	const cctvSummary = [
		{ label: "Total Cameras", value: "84", icon: "📷", tone: "neutral" },
		{ label: "Live Cameras", value: "72", icon: "🟢", tone: "success" },
		{ label: "Offline Cameras", value: "12", icon: "🔴", tone: "danger" },
		{ label: "Recording Active", value: "68", icon: "🎥", tone: "neutral" },
		{ label: "Critical Alerts", value: "6", icon: "⚠️", tone: "danger" },
		{ label: "Storage Usage", value: "78%", icon: "💾", tone: "warning" },
		{ label: "Avg Uptime", value: "97.1%", icon: "⏱️", tone: "neutral" },
		{ label: "Motion Events", value: "214", icon: "🚶", tone: "neutral" },
	];
	const cctvFeeds = [
		{ id: "C-01", name: "Gate A", status: "Live", motion: true, time: "Now" },
		{ id: "C-02", name: "Dock East", status: "Buffering", motion: false, time: "5s" },
		{ id: "C-03", name: "Lobby", status: "Live", motion: true, time: "Now" },
		{ id: "C-04", name: "Parking", status: "Offline", motion: false, time: "2m" },
		{ id: "C-05", name: "Warehouse", status: "Live", motion: false, time: "Now" },
		{ id: "C-06", name: "Perimeter", status: "Live", motion: true, time: "Now" },
		{ id: "C-07", name: "Control Room", status: "Buffering", motion: false, time: "12s" },
		{ id: "C-08", name: "Loading Bay", status: "Live", motion: false, time: "Now" },
		{ id: "C-09", name: "Server Hall", status: "Live", motion: true, time: "Now" },
	];
	const cctvDevices = [
		{
			id: "CCTV-12",
			name: "Dock East",
			region: "Galle",
			status: "Live",
			recording: "On",
			resolution: "1080p",
			fps: 30,
			nightVision: "On",
			motion: "On",
			storage: "72%",
			lastActive: "8s ago",
			alerts: 1,
		},
		{
			id: "CCTV-03",
			name: "Entrance",
			region: "Colombo",
			status: "Offline",
			recording: "Off",
			resolution: "4K",
			fps: 24,
			nightVision: "On",
			motion: "Off",
			storage: "91%",
			lastActive: "12m ago",
			alerts: 3,
		},
		{
			id: "CCTV-18",
			name: "Lobby",
			region: "Kandy",
			status: "Live",
			recording: "On",
			resolution: "1080p",
			fps: 30,
			nightVision: "Off",
			motion: "On",
			storage: "66%",
			lastActive: "Now",
			alerts: 0,
		},
	];
	const cctvEvents = [
		{ id: "EV-01", camera: "Gate A", severity: "High", time: "2 min ago" },
		{ id: "EV-02", camera: "Lobby", severity: "Medium", time: "6 min ago" },
		{ id: "EV-03", camera: "Dock East", severity: "Low", time: "12 min ago" },
	];
	const cctvAlerts = [
		{ id: "AL-01", issue: "Recording failure", severity: "Critical", camera: "CCTV-03", time: "5 min ago" },
		{ id: "AL-02", issue: "Storage full", severity: "Warning", camera: "CCTV-12", time: "22 min ago" },
		{ id: "AL-03", issue: "Unauthorized access", severity: "Critical", camera: "CCTV-18", time: "1h ago" },
	];
	const cctvLogs = [
		{ id: "LG-01", time: "11:12", event: "Stream restart", user: "Eco Admin" },
		{ id: "LG-02", time: "10:48", event: "Resolution change", user: "Eco Admin" },
		{ id: "LG-03", time: "09:20", event: "User access", user: "Security" },
	];
	const cctvAi = [
		"Person detection enabled",
		"Vehicle detection enabled",
		"Intrusion zones active",
		"Face blur privacy",
		"Object left behind alerts",
	];
	const solarSummary = [
		{ label: "Total Solar Sensors", value: "64", icon: "☀️", tone: "neutral" },
		{ label: "Active Sensors", value: "58", icon: "🟢", tone: "success" },
		{ label: "Offline Sensors", value: "6", icon: "🔴", tone: "danger" },
		{ label: "Energy Generated (Today)", value: "812 kWh", icon: "⚡", tone: "neutral" },
		{ label: "Current Power Output", value: "94 kW", icon: "🔆", tone: "neutral" },
		{ label: "Battery Storage", value: "72%", icon: "🔋", tone: "warning" },
		{ label: "Energy Used by Devices", value: "504 kWh", icon: "🏭", tone: "neutral" },
		{ label: "Energy Exported", value: "128 kWh", icon: "🔁", tone: "neutral" },
		{ label: "CO2 Saved", value: "2.4 t", icon: "🌱", tone: "success" },
	];
	const solarSensors = [
		{
			id: "SS-12",
			region: "Kandy",
			status: "Active",
			panel: "Mono",
			power: "2.4",
			energy: "18.2",
			battery: "74%",
			efficiency: "92%",
			temperature: "32°C",
			sunlight: "820",
			updated: "20s ago",
			alerts: 0,
		},
		{
			id: "SS-07",
			region: "Galle",
			status: "Offline",
			panel: "Poly",
			power: "0.0",
			energy: "10.4",
			battery: "38%",
			efficiency: "61%",
			temperature: "29°C",
			sunlight: "560",
			updated: "18m ago",
			alerts: 2,
		},
		{
			id: "SS-19",
			region: "Colombo",
			status: "Warning",
			panel: "Mono",
			power: "1.2",
			energy: "15.1",
			battery: "52%",
			efficiency: "78%",
			temperature: "37°C",
			sunlight: "720",
			updated: "2m ago",
			alerts: 1,
		},
	];
	const solarAlerts = [
		{ id: "SA-01", issue: "Low power output", severity: "Warning", sensor: "SS-19", time: "6 min ago" },
		{ id: "SA-02", issue: "Sensor offline", severity: "Critical", sensor: "SS-07", time: "18 min ago" },
		{ id: "SA-03", issue: "Battery degradation", severity: "Warning", sensor: "SS-07", time: "1h ago" },
	];
	const solarMaintenance = [
		{ id: "SM-01", sensor: "SS-07", issue: "Panel cleaning", priority: "High", eta: "Today 17:00", status: "Scheduled" },
		{ id: "SM-02", sensor: "SS-19", issue: "Dust buildup", priority: "Medium", eta: "Tomorrow 09:00", status: "Due" },
		{ id: "SM-03", sensor: "SS-12", issue: "Routine check", priority: "Low", eta: "Feb 14", status: "Completed" },
	];
	const solarRules = [
		"Switch to grid if battery < 20%",
		"Auto charge battery at off-peak",
		"Alert if efficiency drops suddenly",
		"Prioritize solar during peak sunlight",
	];
	const solarEnv = [
		{ label: "Solar radiation", value: "820 W/m2" },
		{ label: "Ambient temperature", value: "31°C" },
		{ label: "Humidity", value: "62%" },
		{ label: "Weather", value: "Partly cloudy" },
	];
	const regionSummary = [
		{ label: "Total Regions", value: "12", icon: "🧭", tone: "neutral" },
		{ label: "Active Regions", value: "10", icon: "🟢", tone: "success" },
		{ label: "Regions with Alerts", value: "4", icon: "⚠️", tone: "warning" },
		{ label: "Total Devices", value: "128", icon: "🧩", tone: "neutral" },
		{ label: "Offline Devices", value: "14", icon: "🔴", tone: "danger" },
		{ label: "Energy Generated", value: "812 kWh", icon: "⚡", tone: "neutral" },
		{ label: "Energy Consumed", value: "1,024 kWh", icon: "🔌", tone: "neutral" },
		{ label: "Avg Uptime", value: "96.8%", icon: "⏱️", tone: "neutral" },
		{ label: "Security Events", value: "18", icon: "🔐", tone: "warning" },
		{ label: "Est. Cost", value: "$4,920", icon: "💰", tone: "neutral" },
	];
	const regionLeaderboard = [
		{ rank: 1, name: "Colombo", health: "92", uptime: "98.2%", balance: "+12%", alerts: 4, cost: "0.84" },
		{ rank: 2, name: "Kandy", health: "88", uptime: "96.1%", balance: "+6%", alerts: 6, cost: "0.91" },
		{ rank: 3, name: "Galle", health: "84", uptime: "95.2%", balance: "-2%", alerts: 8, cost: "1.02" },
		{ rank: 4, name: "Jaffna", health: "79", uptime: "92.8%", balance: "-6%", alerts: 10, cost: "1.12" },
	];
	const regionAlerts = [
		{ type: "Overheating", count: 12 },
		{ type: "Offline", count: 8 },
		{ type: "Power loss", count: 6 },
		{ type: "Security", count: 5 },
	];
	const regionMaintenance = [
		{ id: "RM-01", region: "Colombo", pending: 6, techs: 3, time: "2h", cost: "$1,200" },
		{ id: "RM-02", region: "Kandy", pending: 4, techs: 2, time: "3h", cost: "$880" },
		{ id: "RM-03", region: "Galle", pending: 5, techs: 2, time: "4h", cost: "$940" },
	];
	const regionInsights = [
		"Region A shows abnormal energy loss.",
		"Region C needs maintenance scaling.",
		"Region B has rising security events.",
	];
	const userModules = [
		{ name: "Light Boards", access: "Admin" },
		{ name: "CCTV", access: "Control" },
		{ name: "Solar Sensors", access: "Control" },
		{ name: "Regions", access: "View" },
		{ name: "Reports", access: "View" },
		{ name: "Controls", access: "Admin" },
	];
	const userAssignments = [
		{ region: "Colombo", devices: 42, access: "Admin" },
		{ region: "Kandy", devices: 28, access: "Control" },
		{ region: "Galle", devices: 18, access: "View" },
	];
	const userActivity = [
		{ id: "UA-01", time: "09:14", action: "Login", detail: "Success" },
		{ id: "UA-02", time: "09:32", action: "Device control", detail: "Restart LB-44" },
		{ id: "UA-03", time: "10:05", action: "Alert ack", detail: "CCTV-03" },
	];
	const apiKeys = [
		{ id: "AK-01", scope: "Read-only", lastUsed: "2 days ago" },
		{ id: "AK-02", scope: "Admin", lastUsed: "6 hours ago" },
	];
	const goToPage = (pageId) => {
		const page = pages.find((item) => item.id === pageId);
		if (!page) {
			return;
		}
		setActivePage(page);
		setActiveSubpage(null);
	};
	const handleViewAllAlerts = () => goToPage("alerts");
	const handleViewRegionStats = () => goToPage("region-analytics");
	const handleAlertStatusChange = (alertId, status) => {
		setAlertStatusOverrides((prev) => ({
			...prev,
			[alertId]: status,
		}));
	};
	const handleUserPanelAction = () => {
		setIsUserPanelOpen(false);
	};
	const buildControlDeviceFromSeed = (device) => {
		if (!device) {
			return null;
		}
		const regionName = device.region || seedData?.regions?.find(
			(region) => region.id === device.regionId
		)?.name;
		const maintenance =
			device.status === "maintenance" ||
			toNumber(device.metrics?.batteryLevel) < 20 ||
			toNumber(device.temperature) > 70
				? "Scheduled"
				: "None";
		return {
			id: device.id,
			name: device.name,
			type: deviceTypeLabels[device.type] || device.type,
			region: regionName || "Unknown",
			status: formatStatusLabel(device.status),
			agent: device.status === "online" ? "Connected" : "Lost",
			maintenance,
			lastCommand: "—",
			temperature: `${toNumber(device.temperature).toFixed(1)}°C`,
			battery: `${Math.round(toNumber(device.metrics?.batteryLevel))}%`,
			uptime: `${toNumber(device.uptime).toFixed(1)}%`,
		};
	};
	const handleViewDeviceFromAlert = (alert) => {
		const device = seedData?.devices?.find(
			(item) => item.name === alert.device || item.id === alert.device
		);
		const mapped = buildControlDeviceFromSeed(device);
		if (mapped) {
			setSelectedControlDevice(mapped);
		}
		goToPage("control");
	};

	const togglePage = (page) => {
		setActivePage(page);
		setActiveSubpage(null);
		if (!page.children) {
			return;
		}
		setExpandedPages((prev) => ({
			...prev,
			[page.id]: !prev[page.id],
		}));
	};

	useEffect(() => {
		if (activePage.id !== "dashboard") {
			if (mapInstanceRef.current) {
				mapInstanceRef.current.remove();
				mapInstanceRef.current = null;
			}
			return;
		}
		if (!mapRef.current || mapInstanceRef.current) {
			return;
		}

		mapInstanceRef.current = initSriLankaMap(mapRef.current);

		return () => {
			if (mapInstanceRef.current) {
				mapInstanceRef.current.remove();
				mapInstanceRef.current = null;
			}
		};
	}, [activePage.id]);

	return (
		<div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
			<button
				type="button"
				className="collapse-btn collapse-float"
				onClick={() => setCollapsed((prev) => !prev)}
				aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
			>
				<span className="collapse-icon" aria-hidden="true">
					{collapsed ? ">" : "<"}
				</span>
			</button>
			<aside className={`sidebar${collapsed ? " collapsed" : ""}`}>
				<div className="sidebar-top">
					<div className="logo-wrap">
						<img
							src="/assets/ecogreen1.png"
							alt="EcoGreen"
							className="logo"
						/>
					</div>
				</div>
				<div className="sidebar-section">
					<div className="sidebar-buttons">
						{pages.map((page) => (
							<div key={page.id} className="nav-item">
								<button
									className={`nav-btn${
										activePage.id === page.id ? " active" : ""
									}`}
									onClick={() => togglePage(page)}
								>
									<span className="nav-icon-wrap">
										<img
											src={page.icon}
											alt=""
											className="nav-icon"
											aria-hidden="true"
										/>
									</span>
									<span className="nav-label">{page.name}</span>
								</button>
								{page.children && !collapsed && expandedPages[page.id] && (
									<div className="subnav">
										{page.children.map((child) => (
											<button
												key={`${page.id}-${child}`}
												className={`subnav-btn${
													activePage.id === page.id &&
													activeSubpage === child
														? " active"
														: ""
												}`}
												onClick={() => setActiveSubpage(child)}
											>
												<span className="subnav-dot" aria-hidden="true" />
												<span className="subnav-label">{child}</span>
											</button>
										))}
									</div>
								)}
								{page.children && collapsed && activePage.id === page.id && (
									<div className="subnav-dots" aria-hidden="true">
										<span className="subnav-line" />
										{page.children.map((child) => (
											<span
												key={`${page.id}-${child}-dot`}
												className="dot"
											/>
										))}
									</div>
								)}
							</div>
						))}
					</div>
				</div>
			</aside>

			<main className="content">
				<section className="panel">
					<nav className="panel-nav">
						<div className="panel-title">
							<h1>
								{activePage.title}
								{activeSubpage ? ` - ${activeSubpage}` : ""}
							</h1>
							<p>{activePage.subtitle}</p>
						</div>
						<div className="panel-actions">
							<img
								src="/assets/noti-navbar.png"
								alt="Notifications"
								className="noti-icon"
							/>
							<button
								type="button"
								className="profile"
								onClick={() => setIsUserPanelOpen(true)}
							>
								<div className="avatar">SG</div>
								<div className="profile-text">
									<span>Eco Admin</span>
									<small>Operator</small>
								</div>
							</button>
						</div>
					</nav>

					<div className="panel-body">
						{isUserPanelOpen ? (
							<div className="user-panel-overlay" role="dialog" aria-modal="true">
								<div className="user-panel">
									<div className="user-panel-header">
										<h3>User Profile & Settings</h3>
										<button type="button" className="drawer-close" onClick={() => setIsUserPanelOpen(false)}>
											Close
										</button>
									</div>
									<div className="user-panel-body">
										<aside className="user-sidebar">
											<h4>Settings</h4>
											<button type="button">Profile</button>
											<button type="button">Security</button>
											<button type="button">Notifications</button>
											<button type="button">Preferences</button>
											<button type="button">Activity Logs</button>
										</aside>
										<div className="user-content">
											<section className="user-card">
											<header className="card-header">
												<h3>Profile Overview</h3>
												<span className="card-subtitle">User Identity</span>
											</header>
											<div className="user-identity">
												<div className="avatar large">SG</div>
												<div>
													<h4>Shalini Gamage</h4>
													<p>Role: Admin</p>
													<p>Email: eco.admin@smartgrid.lk</p>
													<p>User ID: EC-00128</p>
													<p>Assigned regions: Colombo, Kandy</p>
													<p>Created: Jan 12, 2024</p>
													<p>Last login: 5 minutes ago</p>
												</div>
											</div>
											<div className="row-actions">
															<button type="button" onClick={handleUserPanelAction}>
																Edit Profile
															</button>
															<button type="button" onClick={handleUserPanelAction}>
																Change Password
															</button>
											</div>
										</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Personal Information</h3>
											<span className="card-subtitle">Editable Fields</span>
										</header>
										<div className="user-form">
											<input placeholder="First name" defaultValue="Shalini" />
											<input placeholder="Last name" defaultValue="Gamage" />
											<input placeholder="Email" defaultValue="eco.admin@smartgrid.lk" />
											<input placeholder="Phone" defaultValue="+94 77 123 4567" />
											<input placeholder="Time zone" defaultValue="Asia/Colombo" />
											<input placeholder="Language" defaultValue="English" />
											<input placeholder="Job title" defaultValue="Operations Lead" />
										</div>
														<div className="row-actions">
															<button type="button" className="primary-btn" onClick={handleUserPanelAction}>
																Save
															</button>
															<button type="button" onClick={handleUserPanelAction}>
																Cancel
															</button>
														</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Role & Access Control</h3>
											<span className="card-subtitle">RBAC</span>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Module</span>
												<span>Access</span>
											</div>
											{userModules.map((module) => (
												<div key={module.name} className="report-row">
													<span>{module.name}</span>
													<span>{module.access}</span>
												</div>
											))}
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Assigned Regions & Devices</h3>
											<span className="card-subtitle">Assignments</span>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Region</span>
												<span>Device count</span>
												<span>Access</span>
											</div>
											{userAssignments.map((item) => (
												<div key={item.region} className="report-row">
													<span>{item.region}</span>
													<span>{item.devices}</span>
													<span>{item.access}</span>
												</div>
											))}
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Notification Preferences</h3>
											<span className="card-subtitle">Alerts & Notifications</span>
										</header>
										<div className="user-toggle-grid">
											<label className="toggle">
												<input type="checkbox" defaultChecked />
												<span className="toggle-slider" />
												Email alerts
											</label>
											<label className="toggle">
												<input type="checkbox" />
												<span className="toggle-slider" />
												SMS alerts
											</label>
											<label className="toggle">
												<input type="checkbox" defaultChecked />
												<span className="toggle-slider" />
												In-app notifications
											</label>
											<label className="toggle">
												<input type="checkbox" />
												<span className="toggle-slider" />
												Critical only
											</label>
											<label className="toggle">
												<input type="checkbox" defaultChecked />
												<span className="toggle-slider" />
												Daily summary
											</label>
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>UI & Dashboard Preferences</h3>
											<span className="card-subtitle">Personalization</span>
										</header>
										<div className="user-form">
											<input placeholder="Theme" defaultValue="Light" />
											<input placeholder="Default landing" defaultValue="Dashboard" />
											<input placeholder="Preferred charts" defaultValue="Line + Bar" />
											<input placeholder="Table density" defaultValue="Comfortable" />
											<input placeholder="Map style" defaultValue="Standard" />
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Security Settings</h3>
											<span className="card-subtitle">Security Panel</span>
										</header>
										<ul className="report-list">
											<li>2FA: Disabled</li>
											<li>Active sessions: 3</li>
											<li>Last password change: 14 days ago</li>
										</ul>
														<div className="row-actions">
															<button type="button" onClick={handleUserPanelAction}>Enable 2FA</button>
															<button type="button" onClick={handleUserPanelAction}>Logout all sessions</button>
														</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Activity Logs & Audit Trail</h3>
											<span className="card-subtitle">User Activity Logs</span>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Time</span>
												<span>Action</span>
												<span>Detail</span>
											</div>
											{userActivity.map((log) => (
												<div key={log.id} className="report-row">
													<span>{log.time}</span>
													<span>{log.action}</span>
													<span>{log.detail}</span>
												</div>
											))}
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>API & Integration Access</h3>
											<span className="card-subtitle">API Keys</span>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Key</span>
												<span>Scope</span>
												<span>Last used</span>
											</div>
											{apiKeys.map((key) => (
												<div key={key.id} className="report-row">
													<span>{key.id}</span>
													<span>{key.scope}</span>
													<span>{key.lastUsed}</span>
												</div>
											))}
										</div>
														<div className="row-actions">
															<button type="button" className="primary-btn" onClick={handleUserPanelAction}>
																Generate token
															</button>
														</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Privacy & Compliance</h3>
											<span className="card-subtitle">Privacy Settings</span>
										</header>
										<div className="user-toggle-grid">
											<label className="toggle">
												<input type="checkbox" defaultChecked />
												<span className="toggle-slider" />
												Mask sensitive CCTV feeds
											</label>
											<label className="toggle">
												<input type="checkbox" />
												<span className="toggle-slider" />
												Download data permissions
											</label>
										</div>
									</section>

										<section className="user-card">
										<header className="card-header">
											<h3>Account Actions</h3>
											<span className="card-subtitle">Account Deactivation</span>
										</header>
														<div className="row-actions">
															<button type="button" onClick={handleUserPanelAction}>Request role change</button>
															<button type="button" onClick={handleUserPanelAction}>Deactivate account</button>
															<button type="button" className="primary-btn" onClick={handleUserPanelAction}>Logout</button>
														</div>
									</section>
									</div>
								</div>
							</div>
					</div>
						) : null}
						{activePage.id === "alerts" ? (
							<div className="alerts-page">
								<div className="alert-summary-grid">
									{alertSummary.map((card) => (
										<div key={card.label} className={`alert-stat-card ${card.tone}`}>
											<div>
												<p className="alert-stat-label">{card.label}</p>
												<p className="alert-stat-value">{card.value}</p>
											</div>
											<div className="alert-stat-meta">
												<span className="alert-stat-trend">{card.trend}</span>
											</div>
										</div>
									))}
								</div>

								<section className="alert-filters">
									<header className="card-header">
										<h3>Alert Filters Panel</h3>
									</header>
									<div className="filter-grid">
										<div>
											<p className="filter-label">Severity</p>
											<div className="filter-group">
														{alertSeverityOptions.map((option) => (
															<button
																key={option}
																type="button"
																className={`filter-btn${
																	alertFilters.severity === option ? " active" : ""
																}`}
																onClick={() =>
																	setAlertFilters((prev) => ({
																		...prev,
																		severity: option,
																	}))
																}
															>
																{option}
															</button>
														))}
											</div>
										</div>
										<div>
											<p className="filter-label">Device Type</p>
											<div className="filter-group">
														{alertDeviceTypeOptions.map((option) => (
															<button
																key={option}
																type="button"
																className={`filter-btn${
																	alertFilters.deviceType === option ? " active" : ""
																}`}
																onClick={() =>
																	setAlertFilters((prev) => ({
																		...prev,
																		deviceType: option,
																	}))
																}
															>
																{option}
															</button>
														))}
											</div>
										</div>
										<div>
											<p className="filter-label">Region</p>
											<div className="filter-group">
														{regionOptions.map((option) => (
															<button
																key={option}
																type="button"
																className={`filter-btn${
																	alertFilters.region === option ? " active" : ""
																}`}
																onClick={() =>
																	setAlertFilters((prev) => ({
																		...prev,
																		region: option,
																	}))
																}
															>
																{option}
															</button>
														))}
											</div>
										</div>
										<div>
											<p className="filter-label">Status</p>
											<div className="filter-group">
														{alertStatusOptions.map((option) => (
															<button
																key={option}
																type="button"
																className={`filter-btn${
																	alertFilters.status === option ? " active" : ""
																}`}
																onClick={() =>
																	setAlertFilters((prev) => ({
																		...prev,
																		status: option,
																	}))
																}
															>
																{option}
															</button>
														))}
											</div>
										</div>
										<div>
											<p className="filter-label">Time range</p>
											<div className="filter-group">
														{alertTimeOptions.map((option) => (
															<button
																key={option}
																type="button"
																className={`filter-btn${
																	alertFilters.timeRange === option ? " active" : ""
																}`}
																onClick={() =>
																	setAlertFilters((prev) => ({
																		...prev,
																		timeRange: option,
																	}))
																}
															>
																{option}
															</button>
														))}
											</div>
										</div>
									</div>
								</section>

								<div className="alerts-columns">
									<div className="alerts-column">
										<section className="alerts-side-card">
											<header className="card-header">
												<h3>Live Alert Feed</h3>
											</header>
											<div className="feed-list">
												{alertFeed.map((item) => (
													<div key={item.id} className="feed-item">
														<span className="feed-dot" aria-hidden="true" />
														<div>
															<p>{item.message}</p>
															<small>{item.time}</small>
														</div>
													</div>
												))}
											</div>
										</section>

										<section className="alerts-side-card">
											<header className="card-header">
												<h3>Alert Rules Summary</h3>
											</header>
											<div className="rules-list">
												{alertRules.map((rule) => (
													<div key={rule.rule} className="rule-item">
														<span>{rule.rule}</span>
														<strong>{rule.severity}</strong>
													</div>
												))}
											</div>
										</section>
									</div>

									<div className="alerts-column">
										<section className="alerts-side-card">
											<header className="card-header">
												<h3>Alert Trends & Analytics</h3>
											</header>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Alerts by severity">
													<text x="35" y="12" className="chart-label">Critical</text>
													<text x="115" y="12" className="chart-label">Warning</text>
													<text x="200" y="12" className="chart-label">Info</text>
													<text x="270" y="12" className="chart-label">Resolved</text>
													<rect
														x={alertBarRects[0].x}
														y={alertBarRects[0].y}
														width="50"
														height={alertBarRects[0].height}
														rx="10"
														className="bar critical"
													/>
													<rect
														x={alertBarRects[1].x}
														y={alertBarRects[1].y}
														width="50"
														height={alertBarRects[1].height}
														rx="10"
														className="bar warning"
													/>
													<rect
														x={alertBarRects[2].x}
														y={alertBarRects[2].y}
														width="50"
														height={alertBarRects[2].height}
														rx="10"
														className="bar info"
													/>
													<rect
														x={alertBarRects[3].x}
														y={alertBarRects[3].y}
														width="50"
														height={alertBarRects[3].height}
														rx="10"
														className="bar resolved"
													/>
													<text x={alertBarRects[0].x + 25} y="152" className="chart-val">{alertTrend.severityCounts.Critical}</text>
													<text x={alertBarRects[1].x + 25} y="152" className="chart-val">{alertTrend.severityCounts.Warning}</text>
													<text x={alertBarRects[2].x + 25} y="152" className="chart-val">{alertTrend.severityCounts.Info}</text>
													<text x={alertBarRects[3].x + 25} y="152" className="chart-val">{alertTrend.severityCounts.Resolved}</text>
												</svg>
											</div>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Alerts over time">
											<line x1="10" y1="150" x2="350" y2="150" className="chart-axis" />
											<text x="10" y="158" className="chart-label">Start</text>
											<text x="330" y="158" className="chart-label">Now</text>
													<path
														d={alertTrendPath}
														className="chart-line warning"
													/>
												</svg>
											</div>
										</section>

										<section className="alerts-side-card">
											<header className="card-header">
												<h3>Auto-Refresh & Sync Status</h3>
											</header>
											<div className="sync-row">
												<span className="live-dot" aria-hidden="true" />
													<p>Last updated: {lastUpdatedLabel}</p>
												{seedError ? (
													<span className="seed-error-badge">Seed error</span>
												) : null}
											</div>
											<label className="toggle">
												<input
													type="checkbox"
													checked={autoRefresh}
													onChange={() => setAutoRefresh((prev) => !prev)}
												/>
												<span className="toggle-slider" />
												Auto-refresh
											</label>
										</section>
									</div>
								</div>

								<section className="alerts-table-card compact">
									<header className="card-header">
										<h3>Alerts Table</h3>
									</header>
									<div className="bulk-actions">
										<span>Bulk actions</span>
										<div className="bulk-buttons">
											<button className="filter-btn" type="button">
												Mark as resolved
											</button>
											<button className="filter-btn" type="button">
												Assign to maintenance
											</button>
										</div>
									</div>
									<div className="alerts-table-wide">
										<div className="alerts-table-row header">
											<span />
											<span>Severity</span>
											<span>Device Name</span>
											<span>Device Type</span>
											<span>Alert Message</span>
											<span>Region</span>
											<span>Timestamp</span>
											<span>Status</span>
											<span>Actions</span>
										</div>
										{filteredAlertRows.map((alert) => (
											<div
												key={alert.id}
												className="alerts-table-row"
												onClick={() => setSelectedAlert(alert)}
												role="button"
												tabIndex={0}
												onKeyDown={(event) => {
													if (event.key === "Enter") {
														setSelectedAlert(alert);
													}
												}}
											>
												<input type="checkbox" aria-label="Select alert" />
												<span className={`severity-chip ${alert.severity.toLowerCase()}`}>
													{alert.severity}
												</span>
												<span>{alert.device}</span>
												<span>{alert.deviceType}</span>
												<span>{alert.message}</span>
												<span>{alert.region}</span>
												<span>{alert.time}</span>
												<span className={`status-pill ${alert.status.toLowerCase()}`}>
													{alert.status}
												</span>
												<div className="row-actions">
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														handleViewDeviceFromAlert(alert);
													}}
													>
														View device
													</button>
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														handleAlertStatusChange(alert.id, "Resolved");
													}}
													>
														Resolve
													</button>
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														setSelectedAlert(alert);
													}}
													>
														Ack
													</button>
												</div>
											</div>
										))}
									</div>
								</section>

								{selectedAlert ? (
									<div className="alert-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Alert Details</p>
												<h3>{selectedAlert.device}</h3>
												<span className={`severity-chip ${selectedAlert.severity.toLowerCase()}`}>
													{selectedAlert.severity}
												</span>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedAlert(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<p>
												Full alert description: {selectedAlert.message}.
											</p>
											<div className="drawer-grid">
												<div>
													<p>Device metadata</p>
													<ul>
														<li>Type: {selectedAlert.deviceType}</li>
														<li>Region: {selectedAlert.region}</li>
															<li>Status: {selectedAlertStatus}</li>
													</ul>
												</div>
												<div>
													<p>Readings at alert time</p>
													<ul>
														<li>Temperature: 72°C</li>
														<li>Battery: 18%</li>
														<li>Energy: 1.8 kWh</li>
													</ul>
												</div>
											</div>
											<div>
												<p>Last 5 logs before alert</p>
												<ul>
													<li>Voltage drift detected</li>
													<li>Temperature rising</li>
													<li>Battery drop below 25%</li>
													<li>Ping delay 150ms</li>
													<li>Auto retry initiated</li>
												</ul>
											</div>
											<div className="suggested-action">
												<p>Suggested action</p>
												<span>
													Dispatch maintenance crew and throttle power to safe mode.
												</span>
											</div>
										</div>
									</div>
								) : null}
							</div>
						) : activePage.id === "reports" ? (
							<div className="report-page">
								<div className="report-kpi-grid">
									{reportKpis.map((kpi) => (
										<div key={kpi.label} className="report-kpi-card">
											<p className="report-kpi-label">{kpi.label}</p>
											<div className="report-kpi-row">
												<strong>{kpi.value}</strong>
												<span className={`kpi-trend ${kpi.trend}`}>
													{kpi.trend === "up" ? "↑" : "↓"} {kpi.delta}
												</span>
											</div>
										</div>
									))}
								</div>

								<section className="report-card">
									<header className="card-header">
										<h3>Device Performance Report</h3>
									</header>
									<div className="report-table-tools">
										<input type="search" placeholder="Search devices" />
										<div className="row-actions">
											<button type="button">Sort</button>
											<button type="button">Export</button>
										</div>
									</div>
									<div className="report-table">
										<div className="report-row header">
											<span>Device ID</span>
											<span>Type</span>
											<span>Region</span>
											<span>Uptime %</span>
											<span>Downtime (hrs)</span>
											<span>Alerts</span>
											<span>Avg Temp</span>
											<span>Energy Used</span>
											<span>Maintenance</span>
										</div>
										{performanceRows.map((row) => (
											<div key={row.id} className="report-row">
												<span>{row.id}</span>
												<span>{row.type}</span>
												<span>{row.region}</span>
												<span>{row.uptime}</span>
												<span>{row.downtime}</span>
												<span>{row.alerts}</span>
												<span>{row.temp}</span>
												<span>{row.energy}</span>
												<span>{row.maintenance}</span>
											</div>
										))}
									</div>
								</section>

								<section className="report-grid report-grid-4">
									<div className="report-card">
										<header className="card-header">
											<h3>Uptime vs Downtime Charts</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Uptime vs Downtime">
												<text x="30" y="12" className="chart-label">Uptime</text>
												<text x="110" y="12" className="chart-label">Downtime</text>
												<text x="190" y="12" className="chart-label">Online</text>
												<text x="270" y="12" className="chart-label">Offline</text>
												<rect x="30" y="25" width="50" height="100" rx="10" className="bar resolved" />
												<rect x="110" y="70" width="50" height="55" rx="10" className="bar warning" />
												<rect x="190" y="30" width="50" height="95" rx="10" className="bar resolved" />
												<rect x="270" y="90" width="50" height="35" rx="10" className="bar critical" />
												<text x="42" y="150" className="chart-val">96%</text>
												<text x="118" y="150" className="chart-val">42h</text>
												<text x="200" y="150" className="chart-val">160</text>
												<text x="280" y="150" className="chart-val">40</text>
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Energy Consumption Analytics</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Energy by region">
												<text x="35" y="12" className="chart-label">North</text>
												<text x="115" y="12" className="chart-label">South</text>
												<text x="195" y="12" className="chart-label">East</text>
												<text x="275" y="12" className="chart-label">West</text>
												<rect x="30" y="25" width="50" height="100" rx="10" className="bar" />
												<rect x="110" y="45" width="50" height="80" rx="10" className="bar" />
												<rect x="190" y="35" width="50" height="90" rx="10" className="bar" />
												<rect x="270" y="55" width="50" height="70" rx="10" className="bar" />
												<text x="38" y="150" className="chart-val">320</text>
												<text x="118" y="150" className="chart-val">256</text>
												<text x="198" y="150" className="chart-val">284</text>
												<text x="278" y="150" className="chart-val">224</text>
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Alert & Incident Reports</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Alerts by severity">
												<text x="40" y="12" className="chart-label">Critical</text>
												<text x="130" y="12" className="chart-label">Warning</text>
												<text x="225" y="12" className="chart-label">Info</text>
												<rect x="30" y="40" width="60" height="90" rx="10" className="bar critical" />
												<rect x="120" y="60" width="60" height="70" rx="10" className="bar warning" />
												<rect x="210" y="80" width="60" height="50" rx="10" className="bar info" />
												<text x="60" y="152" className="chart-val">18</text>
												<text x="150" y="152" className="chart-val">12</text>
												<text x="240" y="152" className="chart-val">8</text>
											</svg>
										</div>
										<div className="chart-shell">
											<div className="heatmap">
												{Array.from({ length: 20 }).map((_, idx) => (
													<span key={`heat-${idx}`} className={`heat-cell level-${(idx % 5) + 1}`} />
												))}
											</div>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Temperature & Health Trends</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Temperature trends">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">Day 1</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Day 7</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">°C</text>
												<path d="M10 110 L60 95 L110 90 L160 78 L210 84 L260 70 L310 62 L350 58" className="chart-line temp" />
											</svg>
										</div>
										<ul className="report-list">
											<li>Light board overheating: 4 events</li>
											<li>CCTV heat spikes: 3 events</li>
											<li>Solar panel anomalies: 6 events</li>
										</ul>
									</div>
								</section>

								<section className="report-grid report-grid-4">
									<div className="report-card">
										<header className="card-header">
											<h3>Maintenance History Report</h3>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Device</span>
												<span>Type</span>
												<span>Technician</span>
												<span>Duration</span>
												<span>Cost</span>
												<span>Result</span>
											</div>
											{maintenanceHistory.map((item) => (
												<div key={item.id} className="report-row">
													<span>{item.device}</span>
													<span>{item.type}</span>
													<span>{item.tech}</span>
													<span>{item.duration}</span>
													<span>{item.cost}</span>
													<span>{item.result}</span>
												</div>
											))}
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Maintenance frequency">
												<text x="45" y="12" className="chart-label">Q1</text>
												<text x="135" y="12" className="chart-label">Q2</text>
												<text x="225" y="12" className="chart-label">Q3</text>
												<rect x="30" y="60" width="60" height="70" rx="10" className="bar" />
												<rect x="120" y="40" width="60" height="90" rx="10" className="bar" />
												<rect x="210" y="70" width="60" height="60" rx="10" className="bar" />
												<text x="60" y="152" className="chart-val">14</text>
												<text x="150" y="152" className="chart-val">22</text>
												<text x="240" y="152" className="chart-val">10</text>
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Agent Performance Report</h3>
										</header>
										<div className="report-table">
											<div className="report-row header">
												<span>Agent</span>
												<span>Uptime</span>
												<span>Devices</span>
												<span>Success Rate</span>
												<span>Heartbeat Fail</span>
											</div>
											{agentReport.map((agent) => (
												<div key={agent.id} className="report-row">
													<span>{agent.id}</span>
													<span>{agent.uptime}</span>
													<span>{agent.devices}</span>
													<span>{agent.success}</span>
													<span>{agent.heartbeat}</span>
												</div>
											))}
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>SLA Compliance Report</h3>
										</header>
										<div className="sla-gauge">
											<div className="gauge-ring" />
											<div className="gauge-center">
												<strong>99.1%</strong>
												<span>SLA uptime</span>
											</div>
										</div>
										<ul className="report-list">
											<li>Violations: 2</li>
											<li>Breach duration: 38 min</li>
											<li>Penalty estimate: $320</li>
										</ul>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Compliance trend">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">Jan</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Jun</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">%</text>
												<path d="M10 110 L60 96 L110 98 L160 88 L210 82 L260 76 L310 70 L350 62" className="chart-line" />
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Custom Report Builder</h3>
										</header>
										<div className="builder-row">
											<div>
												<p>Drag metrics</p>
												<div className="metric-chips">
													<span>Uptime</span>
													<span>Energy</span>
													<span>Alerts</span>
													<span>Maintenance</span>
												</div>
											</div>
											<div>
												<p>Chart type</p>
												<div className="metric-chips">
													<span>Line</span>
													<span>Bar</span>
													<span>Pie</span>
												</div>
											</div>
										</div>
										<button type="button" className="primary-btn">Save template</button>
									</div>
								</section>

								<section className="report-card">
									<header className="card-header">
										<h3>Report Export & Scheduling</h3>
									</header>
									<div className="export-grid">
										<button type="button" className="primary-btn">Download now</button>
										<button type="button" className="filter-btn">Schedule weekly</button>
										<button type="button" className="filter-btn">Schedule monthly</button>
										<input type="email" placeholder="Email delivery" />
									</div>
								</section>
							</div>
						) : activePage.id === "region-analytics" ? (
							<div className="region-page">
								<div className="region-summary-grid">
									{regionSummary.map((card) => (
										<button
											key={card.label}
											type="button"
											className={`lightboard-summary-card ${card.tone}`}
											onClick={() => setSelectedRegion("Colombo")}
										>
											<div>
												<p className="lightboard-summary-label">{card.label}</p>
												<p className="lightboard-summary-value">{card.value}</p>
											</div>
										</button>
									))}
								</div>



								<div className="region-columns-3">
									<div className="region-card">
										<header className="card-header">
											<h3>Device Distribution by Region</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Device distribution">
												<text x="28" y="12" className="chart-label">Light</text>
												<text x="108" y="12" className="chart-label">CCTV</text>
												<text x="188" y="12" className="chart-label">Solar</text>
												<rect x="30" y="25" width="50" height="100" rx="10" className="bar" />
												<rect x="110" y="40" width="50" height="85" rx="10" className="bar warning" />
												<rect x="190" y="55" width="50" height="70" rx="10" className="bar resolved" />
												<text x="42" y="150" className="chart-val">80</text>
												<text x="122" y="150" className="chart-val">64</text>
												<text x="202" y="150" className="chart-val">56</text>
											</svg>
										</div>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Energy Analytics by Region</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Energy flow">
												<text x="30" y="12" className="chart-label">Generated</text>
												<text x="130" y="12" className="chart-label">Consumed</text>
												<text x="230" y="12" className="chart-label">Exported</text>
												<rect x="30" y="25" width="60" height="100" rx="10" className="bar resolved" />
												<rect x="140" y="35" width="60" height="90" rx="10" className="bar warning" />
												<rect x="250" y="80" width="60" height="45" rx="10" className="bar" />
												<text x="42" y="150" className="chart-val">812</text>
												<text x="152" y="150" className="chart-val">504</text>
												<text x="262" y="150" className="chart-val">128</text>
											</svg>
										</div>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Alert Heatmap & Risk Zones</h3>
										</header>
										<div className="heatmap">
											{Array.from({ length: 20 }).map((_, idx) => (
												<span key={`region-heat-${idx}`} className={`heat-cell level-${(idx % 5) + 1}`} />
											))}
										</div>
										<ul className="report-list">
											{regionAlerts.map((alert) => (
												<li key={alert.type}>
													{alert.type}: {alert.count}
												</li>
											))}
										</ul>
									</div>
								</div>

								<div className="region-columns-4">
									<div className="region-card">
										<header className="card-header">
											<h3>Uptime & Reliability Analysis</h3>
										</header>
										<div className="uptime-grid">
											<div className="uptime-donut">
												<div className="gauge-ring" />
												<div className="gauge-center">
													<strong>96%</strong>
													<span>Uptime</span>
												</div>
											</div>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Incident timeline">
													<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
													<text x="10" y="148" className="chart-label">Week 1</text>
													<text x="350" y="148" className="chart-label" textAnchor="end">Now</text>
													<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">Events</text>
													<path d="M10 120 L60 112 L110 104 L160 95 L210 90 L260 84 L310 80 L350 72" className="chart-line" />
												</svg>
											</div>
										</div>
										<p className="report-note">MTBF: 42 hours</p>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Security Analytics</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Security timeline">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">Mon</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Sun</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">Events</text>
												<path d="M10 110 L60 98 L110 92 L160 85 L210 78 L260 74 L310 68 L350 62" className="chart-line warning" />
											</svg>
										</div>
										<ul className="report-list">
											<li>After-hours activity: 6</li>
											<li>Offline cameras: 3</li>
											<li>Security alerts: 4</li>
										</ul>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Smart Region Scoring</h3>
										</header>
										<div className="score-grid">
											<div className="score-card">
												<strong>92</strong>
												<span>Colombo</span>
												<small>↑ 2%</small>
											</div>
											<div className="score-card">
												<strong>88</strong>
												<span>Kandy</span>
												<small>↓ 1%</small>
											</div>
											<div className="score-card">
												<strong>84</strong>
												<span>Galle</span>
												<small>↑ 3%</small>
											</div>
										</div>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Reports & Export</h3>
										</header>
										<div className="export-grid">
											<button type="button" className="primary-btn">PDF per region</button>
											<button type="button" className="filter-btn">CSV export</button>
											<button type="button" className="filter-btn">Comparison report</button>
										</div>
									</div>
								</div>

								<section className="region-card">
									<header className="card-header">
										<h3>Maintenance Load by Region</h3>
									</header>
									<div className="report-table">
										<div className="report-row header">
											<span>Region</span>
											<span>Pending</span>
											<span>Techs</span>
											<span>Avg Time</span>
											<span>Cost</span>
										</div>
										{regionMaintenance.map((item) => (
											<div key={item.id} className="report-row">
												<span>{item.region}</span>
												<span>{item.pending}</span>
												<span>{item.techs}</span>
												<span>{item.time}</span>
												<span>{item.cost}</span>
											</div>
										))}
									</div>
								</section>

								{selectedRegion ? (
									<div className="region-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Region Detail View</p>
												<h3>{selectedRegion}</h3>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedRegion(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<div className="energy-cards">
												<div>
													<p>Live KPIs</p>
													<strong>Uptime 96%</strong>
												</div>
												<div>
													<p>Devices</p>
													<strong>38</strong>
												</div>
												<div>
													<p>Energy balance</p>
													<strong>+8%</strong>
												</div>
											</div>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Region energy">
													<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
													<text x="10" y="148" className="chart-label">Jan</text>
													<text x="350" y="148" className="chart-label" textAnchor="end">Jun</text>
													<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">kWh</text>
													<path d="M10 115 L60 104 L110 96 L160 82 L210 78 L260 70 L310 66 L350 60" className="chart-line" />
												</svg>
											</div>
											<ul className="report-list">
												<li>Alerts: 4</li>
												<li>Maintenance logs: 2</li>
												<li>Security events: 3</li>
											</ul>
										</div>
									</div>
								) : null}
							</div>
						) : activePage.id === "cctv-cameras" ? (
							<div className="cctv-page">
								<div className="cctv-summary-grid">
									{cctvSummary.map((card) => (
										<button
											key={card.label}
											type="button"
											className={`lightboard-summary-card ${card.tone}`}
										>
											<div>
												<p className="lightboard-summary-label">{card.label}</p>
												<p className="lightboard-summary-value">{card.value}</p>
											</div>
										</button>
									))}
								</div>

								<section className="cctv-live">
									<header className="card-header">
										<h3>Live Camera Grid</h3>
									</header>
									<div className="filter-row">
										<div className="filter-group">
											<button type="button" className={`filter-btn${cctvGrid === "grid-5x5" ? " active" : ""}`} onClick={() => setCctvGrid("grid-5x5")}>
												5x5
											</button>
										</div>
									</div>
									<div className={`cctv-grid ${cctvGrid}`}>
										{cctvFeeds.map((feed) => (
											<div key={feed.id} className="cctv-tile">
												<div className="cctv-thumb">
													<span className={`status-pill ${feed.status.toLowerCase()}`}>
														{feed.status}
													</span>
													{feed.motion ? <span className="motion-dot" /> : null}
													<span className="cctv-time">{feed.time}</span>
												</div>
												<div className="cctv-tile-footer">
													<strong>{feed.name}</strong>
													<div className="row-actions">
														<button type="button">Fullscreen</button>
														<button type="button">Mute</button>
														<button type="button">Snapshot</button>
														<button type="button">Health</button>
													</div>
												</div>
											</div>
										))}
									</div>
								</section>

								<div className="cctv-columns-4">
									<div className="cctv-card">
										<header className="card-header">
											<h3>Security & Health Monitoring</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Health line">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">00:00</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Now</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">Health</text>
												<path d="M10 110 L60 100 L110 95 L160 88 L210 82 L260 78 L310 70 L350 65" className="chart-line" />
											</svg>
										</div>
										<div className="badge-row">
											<span className="status-pill online">Latency OK</span>
											<span className="status-pill warning">Packet loss 2%</span>
											<span className="status-pill resolved">Heartbeat OK</span>
										</div>
									</div>

									<div className="cctv-card">
										<header className="card-header">
											<h3>CCTV Alerts Panel</h3>
										</header>
										<div className="lightboard-alerts">
											{cctvAlerts.map((alert) => (
												<div key={alert.id} className="lightboard-alert">
													<span className={`severity-chip ${alert.severity.toLowerCase()}`}>
														{alert.severity}
													</span>
													<div>
														<p>{alert.issue}</p>
														<small>
															{alert.camera} · {alert.time}
														</small>
													</div>
													<button type="button">Acknowledge</button>
												</div>
											))}
										</div>
									</div>

									<div className="cctv-card">
										<header className="card-header">
											<h3>AI / Smart Features</h3>
										</header>
										<div className="rules-list">
											{cctvAi.map((rule) => (
												<div key={rule} className="rule-item">
													<span>{rule}</span>
													<strong>Active</strong>
												</div>
											))}
										</div>
									</div>
								</div>

								<div className="cctv-columns-2">
									<div className="cctv-card">
										<header className="card-header">
											<h3>Motion Detection & Events</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Motion timeline">
												<text x="10" y="12" className="chart-label">6AM</text>
												<text x="90" y="12" className="chart-label">9AM</text>
												<text x="170" y="12" className="chart-label">12PM</text>
												<text x="250" y="12" className="chart-label">3PM</text>
												<text x="320" y="12" className="chart-label">6PM</text>
												<path d="M10 120 L60 98 L110 88 L160 80 L210 76 L260 70 L310 60 L350 55" className="chart-line" />
												<text x="155" y="155" className="chart-val">Events: 214</text>
											</svg>
										</div>
										<div className="log-table">
											<div className="log-row header">
												<span>Camera</span>
												<span>Severity</span>
												<span>Time</span>
											</div>
											{cctvEvents.map((event) => (
												<div key={event.id} className="log-row">
													<span>{event.camera}</span>
													<span>{event.severity}</span>
													<span>{event.time}</span>
												</div>
											))}
										</div>
									</div>


								</div>

								<section className="cctv-table-card compact">
									<header className="card-header">
										<h3>CCTV Device Table</h3>
									</header>
									<div className="report-table-tools">
										<input type="search" placeholder="Search camera" />
										<div className="row-actions">
											<button type="button">Sort</button>
											<button type="button">Filters</button>
										</div>
									</div>
									<div className="cctv-table">
										<div className="cctv-row header">
											<span>Camera ID</span>
											<span>Name</span>
											<span>Region</span>
											<span>Status</span>
											<span>Recording</span>
											<span>Resolution</span>
											<span>FPS</span>
											<span>Night Vision</span>
											<span>Motion</span>
											<span>Storage</span>
											<span>Last Active</span>
											<span>Alerts</span>
											<span>Actions</span>
										</div>
										{cctvDevices.map((device) => (
											<div key={device.id} className="cctv-row">
												<span>{device.id}</span>
												<span>{device.name}</span>
												<span>{device.region}</span>
												<span className={`status-pill ${device.status.toLowerCase()}`}>
													{device.status}
												</span>
												<span className={`status-pill ${device.recording.toLowerCase()}`}>
													{device.recording}
												</span>
												<span>{device.resolution}</span>
												<span>{device.fps}</span>
												<span>{device.nightVision}</span>
												<span>{device.motion}</span>
												<span>{device.storage}</span>
												<span>{device.lastActive}</span>
												<span>{device.alerts}</span>
												<div className="row-actions">
													<button type="button" onClick={() => setSelectedCamera(device)}>
														Control
													</button>
													<button type="button">View</button>
												</div>
											</div>
										))}
									</div>
								</section>

								<section className="cctv-table-card compact">
									<header className="card-header">
										<h3>Logs & Audit Trail</h3>
									</header>
									<div className="log-table">
										<div className="log-row header">
											<span>Time</span>
											<span>Event</span>
											<span>User</span>
										</div>
										{cctvLogs.map((log) => (
											<div key={log.id} className="log-row">
												<span>{log.time}</span>
												<span>{log.event}</span>
												<span>{log.user}</span>
											</div>
										))}
									</div>
								</section>

								{selectedCamera ? (
									<div className="lightboard-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Camera Control Panel</p>
												<h3>{selectedCamera.name}</h3>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedCamera(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<div className="row-actions">
												<button type="button">Start/Stop Recording</button>
												<button type="button">Enable Motion</button>
												<button type="button">Night Vision</button>
												<button type="button">PTZ Controls</button>
												<button type="button" onClick={() => setCctvConfirmAction("Restart Camera")}>
													Restart Camera
												</button>
												<button type="button" onClick={() => setCctvConfirmAction("Reset Stream")}>
													Reset Stream
												</button>
												<button type="button">Change Resolution/FPS</button>
											</div>
										</div>
									</div>
								) : null}

								{cctvConfirmAction ? (
									<div className="confirmation-modal" role="dialog" aria-modal="true">
										<div className="modal-card">
											<h3>Confirm Action</h3>
											<p>
												You are about to perform: <strong>{cctvConfirmAction}</strong>.
												Admin approval required.
											</p>
											<div className="modal-actions">
												<button type="button" onClick={() => setCctvConfirmAction(null)}>
													Cancel
												</button>
												<button type="button" className="primary-btn" onClick={() => setCctvConfirmAction(null)}>
													Confirm
												</button>
											</div>
										</div>
									</div>
								) : null}
							</div>
						) : activePage.id === "solar-sensors" ? (
							<div className="solar-page">
								<div className="solar-summary-grid">
									{solarSummary.map((card) => (
										<button
											key={card.label}
											type="button"
											className={`lightboard-summary-card ${card.tone}`}
										>
											<div>
												<p className="lightboard-summary-label">{card.label}</p>
												<p className="lightboard-summary-value">{card.value}</p>
											</div>
										</button>
									))}
									<div className="lightboard-summary-card solar-summary-wide">
										<div>
											<p className="lightboard-summary-label">Sustainability Report</p>
											<div className="solar-summary-metrics">
												<div>
													<span>CO2 reduction</span>
													<strong>2.4 t</strong>
												</div>
												<div>
													<span>Trees saved</span>
													<strong>148</strong>
												</div>
												<div>
													<span>Cost savings</span>
													<strong>$2,130</strong>
												</div>
											</div>
										</div>
									</div>
								</div>

								<section className="solar-hero">
									<header className="card-header">
										<h3>Real-Time Power Generation</h3>
									</header>
									<div className="solar-hero-grid">
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Live power output">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">06:00</text>
												<text x="180" y="148" className="chart-label" textAnchor="middle">12:00</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">18:00</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">kW</text>
												<path d="M10 120 L60 92 L110 98 L160 70 L210 76 L260 52 L310 60 L350 40" className="chart-line" />
											</svg>
										</div>
										<div className="solar-gauges">
											<div className="gauge-card">
												<p>Voltage</p>
												<strong>512 V</strong>
											</div>
											<div className="gauge-card">
												<p>Current</p>
												<strong>184 A</strong>
											</div>
											<div className="gauge-card">
												<p>Efficiency</p>
												<strong>92%</strong>
											</div>
											<span className="status-pill online">Optimal</span>
										</div>
									</div>
								</section>

								<section className="solar-table-card compact">
									<header className="card-header">
										<h3>Solar Sensor Device Table</h3>
									</header>
									<div className="report-table-tools">
										<input type="search" placeholder="Search sensor" />
										<div className="row-actions">
											<button type="button">Filters</button>
											<button type="button">Export</button>
										</div>
									</div>
									<div className="solar-table">
										<div className="solar-row header">
											<span>Sensor ID</span>
											<span>Region</span>
											<span>Status</span>
											<span>Panel Type</span>
											<span>Power (kW)</span>
											<span>Energy Today</span>
											<span>Battery</span>
											<span>Efficiency</span>
											<span>Temperature</span>
											<span>Sunlight</span>
											<span>Last Update</span>
											<span>Alerts</span>
											<span>Actions</span>
										</div>
										{solarSensors.map((sensor) => (
											<div key={sensor.id} className="solar-row">
												<span>{sensor.id}</span>
												<span>{sensor.region}</span>
												<span className={`status-pill ${sensor.status.toLowerCase()}`}>
													{sensor.status}
												</span>
												<span>{sensor.panel}</span>
												<span>{sensor.power}</span>
												<span>{sensor.energy}</span>
												<span>{sensor.battery}</span>
												<span>{sensor.efficiency}</span>
												<span>{sensor.temperature}</span>
												<span>{sensor.sunlight} W/m2</span>
												<span>{sensor.updated}</span>
												<span>{sensor.alerts}</span>
												<div className="row-actions">
													<button type="button" onClick={() => setSelectedSolarSensor(sensor)}>
														View
													</button>
													<button type="button">Control</button>
												</div>
											</div>
										))}
									</div>
								</section>

								<div className="solar-columns-2">
									<div className="solar-card">
										<header className="card-header">
											<h3>Energy Production Analytics</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Hourly production">
												<text x="10" y="12" className="chart-label">6AM</text>
												<text x="90" y="12" className="chart-label">9AM</text>
												<text x="170" y="12" className="chart-label">12PM</text>
												<text x="250" y="12" className="chart-label">3PM</text>
												<text x="320" y="12" className="chart-label">6PM</text>
												<path d="M10 130 L60 112 L110 95 L160 70 L210 62 L260 58 L310 72 L350 90" className="chart-line" />
												<text x="155" y="155" className="chart-val">Peak: 94 kW</text>
											</svg>
										</div>
									</div>


								</div>

								<div className="solar-columns-4">
									<div className="solar-card">
										<header className="card-header">
											<h3>Battery Storage Monitoring</h3>
										</header>
										<div className="solar-gauges">
											<div className="gauge-card">
												<p>Health</p>
												<strong>88%</strong>
											</div>
											<div className="gauge-card">
												<p>Charge cycles</p>
												<strong>312</strong>
											</div>
											<span className="status-pill resolved">Healthy</span>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Battery trend">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">30d ago</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Today</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">%</text>
												<path d="M10 120 L60 110 L110 108 L160 98 L210 92 L260 85 L310 80 L350 72" className="chart-line battery" />
											</svg>
										</div>
									</div>

									<div className="solar-card">
										<header className="card-header">
											<h3>Energy Distribution & Usage</h3>
										</header>
										<div className="sankey">
											<div className="sankey-node">Solar</div>
											<div className="sankey-links">
												<span>Solar - Devices</span>
												<span>Solar - Battery</span>
												<span>Solar -Grid</span>
												<span>Battery - Devices</span>
											</div>
										</div>
										<div className="energy-cards">
											<div>
												<p>Efficiency ratio</p>
												<strong>0.86</strong>
											</div>
											<div>
												<p>Export ratio</p>
												<strong>0.18</strong>
											</div>
										</div>
									</div>

									<div className="solar-card">
										<header className="card-header">
											<h3>Solar Alerts & Fault Detection</h3>
										</header>
										<div className="lightboard-alerts">
											{solarAlerts.map((alert) => (
												<div key={alert.id} className="lightboard-alert">
													<span className={`severity-chip ${alert.severity.toLowerCase()}`}>
														{alert.severity}
													</span>
													<div>
														<p>{alert.issue}</p>
														<small>
															{alert.sensor} · {alert.time}
														</small>
													</div>
													<button type="button">Acknowledge</button>
												</div>
											))}
										</div>
									</div>

								</div>

								<section className="solar-card">
									<header className="card-header">
										<h3>Maintenance & Cleaning</h3>
									</header>
									<div className="maintenance-table">
										<div className="maintenance-row header">
											<span>Sensor</span>
											<span>Issue</span>
											<span>Priority</span>
											<span>ETA</span>
											<span>Status</span>
											<span>Assigned</span>
										</div>
										{solarMaintenance.map((item) => (
											<div key={item.id} className="maintenance-row">
												<span>{item.sensor}</span>
												<span>{item.issue}</span>
												<span>{item.priority}</span>
												<span>{item.eta}</span>
												<span>{item.status}</span>
												<span>Team A</span>
											</div>
										))}
									</div>
								</section>

								{selectedSolarSensor ? (
									<div className="lightboard-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Solar Sensor Details</p>
												<h3>{selectedSolarSensor.id}</h3>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedSolarSensor(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<p>Live metrics and historical charts for this sensor.</p>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Sensor history">
													<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
													<text x="10" y="148" className="chart-label">7d ago</text>
													<text x="350" y="148" className="chart-label" textAnchor="end">Today</text>
													<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">Value</text>
													<path d="M10 120 L60 110 L110 100 L160 82 L210 76 L260 70 L310 64 L350 58" className="chart-line" />
												</svg>
											</div>
											<ul>
												<li>Alert history: 3</li>
												<li>Maintenance history: 2</li>
											</ul>
										</div>
									</div>
								) : null}
							</div>
						) : activePage.id === "light-boards" ? (
							<div className="lightboard-page">
								<div className="lightboard-summary-grid">
									{lightBoardSummary.map((card) => (
										<button
											key={card.label}
											type="button"
											className={`lightboard-summary-card ${card.tone}`}
										>
											<div>
												<p className="lightboard-summary-label">{card.label}</p>
												<p className="lightboard-summary-value">{card.value}</p>
											</div>
										</button>
									))}
								</div>

								<div className="lightboard-columns-3">
									<section className="lightboard-card">
										<header className="card-header">
											<h3>Light Board Health</h3>
										</header>
										<div className="filter-row">
											<div className="filter-group">
												<button
													type="button"
													className={`filter-btn${lightBoardRange === "24h" ? " active" : ""}`}
													onClick={() => setLightBoardRange("24h")}
												>
													Last 24h
												</button>
												<button
													type="button"
													className={`filter-btn${lightBoardRange === "7d" ? " active" : ""}`}
													onClick={() => setLightBoardRange("7d")}
												>
													7d
												</button>
											</div>
											<div className="legend-inline">
												<span className="legend-pill temp">Temperature</span>
												<span className="legend-pill battery">Voltage</span>
											</div>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Health trend">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">24h ago</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Now</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">°C</text>
												<path d="M10 110 L60 92 L110 96 L160 80 L210 88 L260 70 L310 62 L350 58" className="chart-line temp" />
											</svg>
										</div>
										<div className="badge-row">
											<span className="status-pill online">Heartbeat OK</span>
											<span className="status-pill warning">Voltage Warning</span>
											<span className="status-pill resolved">Stable</span>
										</div>
									</section>

									<section className="lightboard-card">
										<header className="card-header">
											<h3>Energy & Cost Analytics</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Daily kWh">
												<text x="35" y="12" className="chart-label">Mon</text>
												<text x="115" y="12" className="chart-label">Tue</text>
												<text x="195" y="12" className="chart-label">Wed</text>
												<text x="275" y="12" className="chart-label">Thu</text>
												<rect x="30" y="35" width="50" height="90" rx="10" className="bar" />
												<rect x="110" y="25" width="50" height="100" rx="10" className="bar" />
												<rect x="190" y="55" width="50" height="70" rx="10" className="bar" />
												<rect x="270" y="20" width="50" height="105" rx="10" className="bar" />
												<text x="38" y="150" className="chart-val">98</text>
												<text x="118" y="150" className="chart-val">112</text>
												<text x="198" y="150" className="chart-val">86</text>
												<text x="278" y="150" className="chart-val">118</text>
											</svg>
										</div>
										<div className="energy-cards">
											<div>
												<p>Peak vs Off-peak</p>
												<strong>62% off-peak</strong>
											</div>
											<div>
												<p>Cost estimate</p>
												<strong>$1,284</strong>
											</div>
											<div>
												<p>CO₂ savings</p>
												<strong>1.2 t</strong>
											</div>
										</div>
									</section>


								</div>

								<div className="lightboard-columns-4">
									<section className="lightboard-card">
										<header className="card-header">
											<h3>Light Board Alerts</h3>
										</header>
										<div className="filter-row">
											<div className="filter-group">
												<button type="button" className="filter-btn active">All</button>
												<button type="button" className="filter-btn">Critical</button>
												<button type="button" className="filter-btn">Warning</button>
											</div>
										</div>
										<div className="lightboard-alerts">
											{lightBoardAlerts.map((alert) => (
												<div key={alert.id} className="lightboard-alert">
													<span className={`severity-chip ${alert.severity.toLowerCase()}`}>
														{alert.severity}
													</span>
													<div>
														<p>{alert.issue}</p>
														<small>
															{alert.device} · {alert.time}
														</small>
													</div>
													<button type="button">Acknowledge</button>
												</div>
											))}
										</div>
									</section>

									<section className="lightboard-card">
										<header className="card-header">
											<h3>Uptime & Logs</h3>
										</header>
										<div className="uptime-grid">
											<div className="uptime-donut">
												<div className="gauge-ring" />
												<div className="gauge-center">
													<strong>96%</strong>
													<span>Uptime</span>
												</div>
											</div>
											<div className="chart-shell">
												<svg viewBox="0 0 360 160" role="img" aria-label="Uptime timeline">
													<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
													<text x="10" y="148" className="chart-label">7d ago</text>
													<text x="350" y="148" className="chart-label" textAnchor="end">Today</text>
													<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">%</text>
													<path d="M10 115 L60 110 L110 108 L160 96 L210 92 L260 88 L310 82 L350 75" className="chart-line" />
												</svg>
											</div>
										</div>
										<div className="log-table">
											<div className="log-row header">
												<span>Time</span>
												<span>Event</span>
												<span>Result</span>
											</div>
											{lightBoardLogs.map((log) => (
												<div key={log.id} className="log-row">
													<span>{log.time}</span>
													<span>{log.event}</span>
													<span>{log.result}</span>
												</div>
											))}
										</div>
									</section>

									<section className="lightboard-card">
										<header className="card-header">
											<h3>Automation & Rules</h3>
										</header>
										<div className="rules-list">
											{lightBoardRules.map((rule) => (
												<div key={rule} className="rule-item">
													<span>{rule}</span>
													<strong>Active</strong>
												</div>
											))}
										</div>
									</section>
								</div>

								<section className="lightboard-table-card compact">
									<header className="card-header">
										<h3>Light Board Device Table</h3>
									</header>
									<div className="report-table-tools">
										<input type="search" placeholder="Search device or region" />
										<div className="row-actions">
											<button type="button">Sort</button>
											<button type="button">Filters</button>
										</div>
									</div>
									<div className="lightboard-table">
										<div className="lightboard-row header">
											<span>Device ID</span>
											<span>Board Name</span>
											<span>Region</span>
											<span>Status</span>
											<span>Brightness</span>
											<span>Temperature</span>
											<span>Power</span>
											<span>Energy (kWh)</span>
											<span>Uptime</span>
											<span>Last Ping</span>
											<span>Maintenance</span>
											<span>Alerts</span>
											<span>Actions</span>
										</div>
										{lightBoardDevices.map((device) => (
											<div key={device.id} className="lightboard-row">
												<span>{device.id}</span>
												<span>{device.name}</span>
												<span>{device.region}</span>
												<span className={`status-pill ${device.status.toLowerCase()}`}>
													{device.status}
												</span>
												<span>{device.brightness}%</span>
												<span>{device.temperature}</span>
												<span>{device.power}</span>
												<span>{device.energy}</span>
												<span>{device.uptime}</span>
												<span>{device.ping}</span>
												<span>{device.maintenance}</span>
												<span>{device.alerts}</span>
												<div className="row-actions">
													<button type="button">View</button>
													<button type="button" onClick={() => setSelectedLightBoard(device)}>
														Control
													</button>
												</div>
											</div>
										))}
									</div>
									<div className="table-footer">
										<span>Pagination 1 / 6</span>
										<div className="row-actions">
											<button type="button">Prev</button>
											<button type="button">Next</button>
										</div>
									</div>
								</section>

								<section className="lightboard-table-card compact">
									<header className="card-header">
										<h3>Maintenance & Service</h3>
									</header>
									<div className="maintenance-table">
										<div className="maintenance-row header">
											<span>Device</span>
											<span>Issue</span>
											<span>Priority</span>
											<span>Technician</span>
											<span>ETA</span>
											<span>Status</span>
										</div>
										{lightBoardMaintenance.map((item) => (
											<div key={item.id} className="maintenance-row">
												<span>{item.device}</span>
												<span>{item.issue}</span>
												<span>{item.priority}</span>
												<span>{item.tech}</span>
												<span>{item.eta}</span>
												<span>{item.status}</span>
											</div>
										))}
									</div>
								</section>
								{selectedLightBoard ? (
									<div className="lightboard-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Device Quick Control</p>
												<h3>{selectedLightBoard.name}</h3>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedLightBoard(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<div className="drawer-grid">
												<div>
													<p>Device metadata</p>
													<ul>
														<li>ID: {selectedLightBoard.id}</li>
														<li>Region: {selectedLightBoard.region}</li>
														<li>Status: {selectedLightBoard.status}</li>
													</ul>
												</div>
												<div>
													<p>Live stats</p>
													<ul>
														<li>Temperature: {selectedLightBoard.temperature}</li>
														<li>Brightness: {selectedLightBoard.brightness}%</li>
														<li>Uptime: {selectedLightBoard.uptime}</li>
													</ul>
												</div>
											</div>
											<div className="lightboard-controls">
												<div className="toggle">
													<input type="checkbox" defaultChecked />
													<span className="toggle-slider" />
													Power ON/OFF
												</div>
												<label>
													Brightness
													<input type="range" min="0" max="100" defaultValue={selectedLightBoard.brightness} />
												</label>
												<div className="toggle">
													<input type="checkbox" defaultChecked />
													<span className="toggle-slider" />
													Auto-schedule
												</div>
												<div className="row-actions">
													<button type="button" onClick={() => setLightBoardConfirmAction("Reset Device")}>
														Reset Device
													</button>
													<button type="button" onClick={() => setLightBoardConfirmAction("Restart Agent")}>
														Restart Agent
													</button>
													<button type="button">Switch Power Mode</button>
												</div>
											</div>
										</div>
									</div>
								) : null}

								{lightBoardConfirmAction ? (
									<div className="confirmation-modal" role="dialog" aria-modal="true">
										<div className="modal-card">
											<h3>Confirm Action</h3>
											<p>
												You are about to perform: <strong>{lightBoardConfirmAction}</strong>.
												Please confirm to proceed.
											</p>
											<div className="modal-actions">
												<button type="button" onClick={() => setLightBoardConfirmAction(null)}>
													Cancel
												</button>
												<button type="button" className="primary-btn" onClick={() => setLightBoardConfirmAction(null)}>
													Confirm
												</button>
											</div>
										</div>
									</div>
								) : null}
							</div>
						) : activePage.id === "control" ? (
							<div className="control-page">
								<div className="control-summary-grid">
									{controlSummary.map((card) => (
										<div key={card.label} className={`control-stat-card ${card.tone}`}>
											<div>
												<p className="control-stat-label">{card.label}</p>
												<p className="control-stat-value">{card.value}</p>
												<p className="control-stat-hint">{card.meta}</p>
											</div>
										</div>
									))}
								</div>

								<section className="control-actions">
									<header className="card-header">
										<h3>Global Control Actions (Admin)</h3>
									</header>
									<div className="action-buttons">
										<button type="button" onClick={() => setConfirmAction("Restart Selected Devices")}>
											Restart Selected Devices
										</button>
										<button type="button" onClick={() => setConfirmAction("Disable Device")}>
											Disable Device
										</button>
										<button type="button" onClick={() => setConfirmAction("Reconnect Agent")}>
											Reconnect Agent
										</button>
										<button type="button" onClick={() => setConfirmAction("Schedule Maintenance")}>
											Schedule Maintenance
										</button>
										<button type="button" onClick={() => setConfirmAction("Push Firmware Update")}>
											Push Firmware Update
										</button>
									</div>
								</section>

								<div className="control-columns">
									<section className="control-logs">
									<header className="card-header">
											<h3>Command Logs & Audit Trail</h3>
									</header>
									<div className="control-log-table">
										<div className="control-log-row header">
											<span>Timestamp</span>
											<span>User</span>
											<span>Action</span>
											<span>Device(s)</span>
											<span>Result</span>
										</div>
										{controlLogs.map((log) => (
											<div key={log.id} className="control-log-row">
												<span>{log.time}</span>
												<span>{log.user}</span>
												<span>{log.action}</span>
												<span>{log.target}</span>
												<span>{log.result}</span>
											</div>
										))}
									</div>
								</section>

								<section className="control-side-card">
									<header className="card-header">
										<h3>Command Execution Status</h3>
									</header>
									<div className="status-list">
										{commandStatus.map((command) => (
											<div key={command.id} className="status-item">
												<strong>{command.status}</strong>
												<span>{command.device}</span>
												<small>{command.time}</small>
											</div>
										))}
									</div>
								</section>
							</div>

							<div className="control-row-grid">
								<section className="control-side-card">
									<header className="card-header">
										<h3>Maintenance Scheduler</h3>
									</header>
									<div className="schedule-list">
										{maintenanceSchedule.map((item) => (
											<div key={item.id} className={`schedule-item ${item.status.toLowerCase()}`}>
												<div>
													<strong>{item.device}</strong>
													<p>{item.time}</p>
												</div>
												<span>{item.status}</span>
												<small>{item.tech}</small>
											</div>
										))}
									</div>
								</section>

								<section className="control-side-card">
									<header className="card-header">
										<h3>Firmware Management</h3>
									</header>
									<div className="firmware-list">
										{firmwareInfo.map((fw) => (
											<div key={fw.type} className="firmware-item">
												<div>
													<strong>{fw.type}</strong>
													<p>Current: {fw.current}</p>
													<p>Latest: {fw.latest}</p>
												</div>
												<div className="row-actions">
													<button type="button">Push update</button>
													<button type="button">Rollback</button>
												</div>
											</div>
										))}
									</div>
								</section>

								<section className="control-side-card">
									<header className="card-header">
										<h3>Agent Control Panel</h3>
									</header>
									<div className="agent-list">
										{agentPanel.map((agent) => (
											<div key={agent.id} className="agent-item">
												<div>
													<strong>{agent.id}</strong>
													<p>{agent.devices} devices</p>
													<p>Heartbeat: {agent.heartbeat}</p>
												</div>
												<div>
													<span className={`status-pill ${agent.status.toLowerCase()}`}>
														{agent.status}
													</span>
													<div className="row-actions">
														<button type="button">Restart</button>
														<button type="button">Reconnect</button>
													</div>
												</div>
											</div>
										))}
									</div>
								</section>
							</div>

							<section className="control-table-card compact">
								<header className="card-header">
									<h3>Device Control Table</h3>
								</header>
								<div className="control-table">
									<div className="control-table-row header">
										<span />
										<span>Device Name</span>
										<span>Type</span>
										<span>Region</span>
										<span>Status</span>
										<span>Agent</span>
										<span>Maintenance</span>
										<span>Last Command</span>
										<span>Actions</span>
									</div>
									{controlDevices.map((device) => (
										<div
											key={device.id}
											className="control-table-row"
											onClick={() => setSelectedControlDevice(device)}
											role="button"
											tabIndex={0}
											onKeyDown={(event) => {
												if (event.key === "Enter") {
													setSelectedControlDevice(device);
												}
											}}
										>
											<input type="checkbox" aria-label="Select device" />
											<span>{device.name}</span>
											<span>{device.type}</span>
											<span>{device.region}</span>
											<span className={`status-pill ${device.status.toLowerCase()}`}>
												{device.status}
											</span>
											<span className={`status-pill ${device.agent.toLowerCase()}`}>
												{device.agent}
											</span>
											<span>{device.maintenance}</span>
											<span>{device.lastCommand}</span>
											<div className="row-actions">
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														setConfirmAction(`Restart ${device.name}`);
													}}
													>
														Restart
													</button>
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														setConfirmAction(`Toggle ${device.name}`);
													}}
													>
														Enable/Disable
													</button>
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														setSelectedControlDevice(device);
													}}
													>
														View Logs
													</button>
													<button
														type="button"
														onClick={(event) => {
														event.stopPropagation();
														setConfirmAction(`Assign ${device.name}`);
													}}
													>
														Assign
													</button>
											</div>
										</div>
									))}
								</div>
							</section>

								{selectedControlDevice ? (
									<div className="control-drawer">
										<div className="drawer-header">
											<div>
												<p className="drawer-title">Device Control</p>
												<h3>{selectedControlDevice.name}</h3>
											</div>
											<button
												type="button"
												className="drawer-close"
												onClick={() => setSelectedControlDevice(null)}
											>
												Close
											</button>
										</div>
										<div className="drawer-body">
											<div className="drawer-grid">
												<div>
													<p>Device metadata</p>
													<ul>
														<li>Type: {selectedControlDevice.type}</li>
														<li>Region: {selectedControlDevice.region}</li>
														<li>Status: {selectedControlDevice.status}</li>
													</ul>
												</div>
												<div>
													<p>Live stats</p>
													<ul>
																	<li>Temperature: {selectedControlDevice.temperature}</li>
																	<li>Battery: {selectedControlDevice.battery}</li>
																	<li>Uptime: {selectedControlDevice.uptime}</li>
													</ul>
												</div>
											</div>
											<div className="action-buttons">
												<button type="button">Restart</button>
												<button type="button">Shutdown</button>
												<button type="button">Reset agent</button>
											</div>
											<div>
												<p>Command history</p>
												<ul>
													<li>Restart - 2h ago</li>
													<li>Firmware update - 1d ago</li>
													<li>Agent reconnect - 2d ago</li>
												</ul>
											</div>
										</div>
									</div>
							) : null}

							{confirmAction ? (
								<div className="confirmation-modal" role="dialog" aria-modal="true">
									<div className="modal-card">
										<h3>Confirm Action</h3>
										<p>
											You are about to perform: <strong>{confirmAction}</strong>.
											This requires admin approval.
										</p>
										<div className="modal-actions">
											<button type="button" onClick={() => setConfirmAction(null)}>
												Cancel
											</button>
											<button type="button" className="primary-btn" onClick={() => setConfirmAction(null)}>
												Confirm
											</button>
										</div>
									</div>
								</div>
								) : null}
							</div>
						) : (
							<>
								<div className="overview-grid">
									<div className="overview-left">
										<div className="overview-cards">
											{overviewCards.map((card) => (
												<div key={card.label} className="overview-card">
													<div className="overview-card-header">
														<p className="overview-label">{card.label}</p>
													</div>
													<p className="overview-value">{card.value}</p>
												</div>
											))}
										</div>
										<div className="overview-quick-grid">
											<section className="dashboard-card">
												<header className="card-header">
													<h3>Device Status Breakdown</h3>
												</header>
												<div className="pie-layout">
													<div className="pie-chart" aria-hidden="true">
														<div className="pie-hole" />
													</div>
													<div className="pie-legend">
														<button className="legend-row" type="button">
															<span className="legend-dot online" />
															Online
															<strong>{statusBreakdown.onlinePct}%</strong>
														</button>
														<button className="legend-row" type="button">
															<span className="legend-dot offline" />
															Offline
															<strong>{statusBreakdown.offlinePct}%</strong>
														</button>
														<button className="legend-row" type="button">
															<span className="legend-dot warning" />
															Warning
															<strong>{statusBreakdown.maintenancePct}%</strong>
														</button>
													</div>
												</div>
											</section>

											<section className="dashboard-card">
												<header className="card-header">
													<h3>Uptime & Downtime Stats</h3>
												</header>
												<div className="chart-shell">
													<svg viewBox="0 0 360 160" role="img" aria-label="Uptime stats">
										<text x="35" y="14" className="chart-label">Light</text>
										<text x="115" y="14" className="chart-label">CCTV</text>
										<text x="195" y="14" className="chart-label">Solar</text>
										<text x="265" y="14" className="chart-label">Downtime</text>
														<rect
															x={uptimeBars[0].x}
															y={uptimeBars[0].y}
															width="50"
															height={uptimeBars[0].height}
															rx="10"
															className="bar primary"
														/>
														<rect
															x={uptimeBars[1].x}
															y={uptimeBars[1].y}
															width="50"
															height={uptimeBars[1].height}
															rx="10"
															className="bar secondary"
														/>
														<rect
															x={uptimeBars[2].x}
															y={uptimeBars[2].y}
															width="50"
															height={uptimeBars[2].height}
															rx="10"
															className="bar primary"
														/>
														<rect
															x={uptimeBars[3].x}
															y={uptimeBars[3].y}
															width="50"
															height={uptimeBars[3].height}
															rx="10"
															className="bar secondary"
														/>
													</svg>
												</div>
											</section>
										</div>
									</div>
									<div className="overview-map">
										<div className="map-header">
											<h2>Sri Lanka Coverage</h2>
											<span className="map-lock">Zoom locked</span>
										</div>
										<div className="map-frame">
											<div
												className="map-canvas"
												ref={mapRef}
												role="img"
												aria-label="Sri Lanka map"
											/>
										</div>
									</div>
								</div>

								<div className="dashboard-grid">
									<section className="dashboard-card">
										<header className="card-header">
											<h3>Energy Usage Overview</h3>
										</header>
										<div className="filter-row">
											<div className="filter-group">
												<button
													className={`filter-btn${
														energyRange === "24h" ? " active" : ""
													}`}
													onClick={() => setEnergyRange("24h")}
													type="button"
												>
													Last 24h
												</button>
												<button
													className={`filter-btn${
														energyRange === "7d" ? " active" : ""
													}`}
													onClick={() => setEnergyRange("7d")}
													type="button"
												>
													7 days
												</button>
											</div>
											<div className="filter-group">
												<button
													className={`filter-btn${
														energyGroup === "All devices" ? " active" : ""
													}`}
													onClick={() => setEnergyGroup("All devices")}
													type="button"
												>
													All devices
												</button>
												<button
													className={`filter-btn${
														energyGroup === "Light Boards" ? " active" : ""
													}`}
													onClick={() => setEnergyGroup("Light Boards")}
													type="button"
												>
													Light Boards
												</button>
												<button
													className={`filter-btn${
														energyGroup === "Solar Sensors" ? " active" : ""
													}`}
													onClick={() => setEnergyGroup("Solar Sensors")}
													type="button"
												>
													Solar Sensors
												</button>
											</div>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 160" role="img" aria-label="Energy usage">
												<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
												<text x="10" y="148" className="chart-label">Start</text>
												<text x="350" y="148" className="chart-label" textAnchor="end">Now</text>
												<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">kWh</text>
												<path
														d={energyPath}
												className="chart-line"
											/>
												<path
														d={energyBaselinePath}
												className="chart-line muted"
											/>
											</svg>
										</div>
									</section>

								<section className="dashboard-card">
									<header className="card-header">
										<h3>Temperature & Battery Trends</h3>
									</header>
									<div className="filter-row">
										<div className="filter-group">
											<button
												className={`filter-btn${
													healthRange === "Last hour" ? " active" : ""
												}`}
												onClick={() => setHealthRange("Last hour")}
												type="button"
											>
												Last hour
											</button>
											<button
												className={`filter-btn${
													healthRange === "Last day" ? " active" : ""
												}`}
												onClick={() => setHealthRange("Last day")}
												type="button"
											>
												Last day
											</button>
										</div>
										<div className="legend-inline">
											<span className="legend-pill temp">Avg temperature</span>
											<span className="legend-pill battery">Avg battery</span>
										</div>
									</div>
									<div className="chart-shell">
										<svg viewBox="0 0 360 160" role="img" aria-label="Health trends">
											<line x1="10" y1="130" x2="350" y2="130" className="chart-axis" />
											<text x="10" y="148" className="chart-label">Start</text>
											<text x="350" y="148" className="chart-label" textAnchor="end">Now</text>
											<text x="5" y="65" className="chart-label" textAnchor="end" transform="rotate(-90 5 65)">°C / %</text>
											<path
														d={temperaturePath}
											className="chart-line temp"
										/>
											<path
														d={batteryPath}
											className="chart-line battery"
										/>
										</svg>
									</div>
								</section>

								<section className="dashboard-card span-2">
									<header className="card-header">
										<h3>Device Type Summary</h3>
									</header>
									<div className="device-type-grid">
										{deviceTypes.map((device) => (
											<div key={device.name} className="mini-card">
												<div className="mini-card-title">
													<span>{device.icon}</span>
													<strong>{device.name}</strong>
												</div>
												<div className="mini-stat-row">
													<div className="mini-stat-card">
														<span>Total</span>
														<strong>{device.total}</strong>
													</div>
													<div className="mini-stat-card">
														<span>Online</span>
														<strong>{device.onlinePct}%</strong>
													</div>
													<div className="mini-stat-card">
														<span>Offline</span>
														<strong>{device.offline}</strong>
													</div>
												</div>
											</div>
										))}
									</div>
								</section>

								<section className="dashboard-card">
									<header className="card-header">
										<h3>Region Health Snapshot</h3>
												<button
													type="button"
													className="filter-btn"
													onClick={handleViewRegionStats}
												>
													View region stats
												</button>
									</header>
									<div className="region-table">
										<div className="region-row header">
											<span>Region</span>
											<span>Devices</span>
											<span>Online %</span>
											<span>Energy</span>
										</div>
										{regions.map((region) => (
											<div key={region.name} className="region-row">
												<span>{region.name}</span>
												<span>{region.devices}</span>
												<span>{region.onlinePct}%</span>
												<span>{region.energy}</span>
											</div>
										))}
									</div>
								</section>

								<section className="dashboard-card alerts-snapshot">
									<header className="card-header">
										<h3>Alerts Snapshot Panel</h3>
									</header>
									<div className="alerts-table">
										<div className="alerts-row header">
											<span>Device</span>
											<span>Severity</span>
											<span>Message</span>
											<span>Time</span>
										</div>
										{recentAlerts.map((alert) => (
											<div key={alert.device} className="alerts-row">
												<span>{alert.device}</span>
												<span
													className={`severity ${alert.severity.toLowerCase()}`}
												>
													{alert.severity}
												</span>
												<span>{alert.message}</span>
												<span>{alert.time}</span>
											</div>
										))}
									</div>
										<button type="button" className="primary-btn" onClick={handleViewAllAlerts}>
										View All Alerts
									</button>
								</section>

							</div>
							</>
						)}
					</div>
				</section>
			</main>
		</div>
	);
}

export default App;
