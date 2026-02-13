import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import "./App.css";
import { initSriLankaMap } from "./map";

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
	const overviewCards = [
		{ label: "Total Devices", value: "128" },
		{ label: "Online Devices", value: "102", icon: "🟢" },
		{ label: "Offline Devices", value: "26", icon: "🔴" },
		{ label: "Critical Alerts", value: "5", icon: "⚠️" },
		{ label: "Average Temperature", value: "28.4°C", icon: "🌡️" },
		{ label: "Average Battery", value: "76%", icon: "🔋" },
		{ label: "Total Energy Usage", value: "42.7 kWh", icon: "⚡" },
		{ label: "Average Uptime", value: "96.2%", icon: "⏱️" },
	];
	const deviceTypes = [
		{ name: "Light Boards", icon: "💡", total: 64, onlinePct: 92, offline: 5 },
		{ name: "CCTV Cameras", icon: "📷", total: 38, onlinePct: 88, offline: 4 },
		{ name: "Solar Sensors", icon: "☀️", total: 26, onlinePct: 96, offline: 1 },
	];
	const recentAlerts = [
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
	const regions = [
		{ name: "Colombo", devices: 48, onlinePct: 94, energy: "12.4 kWh" },
		{ name: "Kandy", devices: 32, onlinePct: 89, energy: "9.1 kWh" },
		{ name: "Galle", devices: 24, onlinePct: 92, energy: "7.6 kWh" },
		{ name: "Jaffna", devices: 24, onlinePct: 86, energy: "6.8 kWh" },
	];
	const alertSummary = [
		{ label: "Total Alerts", value: "128", trend: "↑ 6%", tone: "neutral" },
		{ label: "Critical Alerts", value: "14", trend: "↑ 2%", tone: "critical", icon: "🔴" },
		{ label: "Warning Alerts", value: "36", trend: "↓ 4%", tone: "warning", icon: "🟠" },
		{ label: "Resolved Alerts", value: "78", trend: "↑ 8%", tone: "resolved", icon: "🟢" },
		{ label: "Avg Resolution Time", value: "18m", trend: "↓ 12%", tone: "neutral", icon: "⏱️" },
	];
	const alertRows = [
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
	const alertFeed = [
		{ id: "F-01", message: "LB-22 flicker detected", time: "Just now" },
		{ id: "F-02", message: "Solar-03 output drop", time: "1 min ago" },
		{ id: "F-03", message: "CCTV-09 stream delay", time: "4 min ago" },
		{ id: "F-04", message: "LB-05 offline", time: "7 min ago" },
		{ id: "F-05", message: "Solar-11 temp spike", time: "11 min ago" },
	];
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
	}, []);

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
												<button type="button">Edit Profile</button>
												<button type="button">Change Password</button>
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
											<button type="button" className="primary-btn">Save</button>
											<button type="button">Cancel</button>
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
											<button type="button">Enable 2FA</button>
											<button type="button">Logout all sessions</button>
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
											<button type="button" className="primary-btn">Generate token</button>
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
											<button type="button">Request role change</button>
											<button type="button">Deactivate account</button>
											<button type="button" className="primary-btn">Logout</button>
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
												<button className="filter-btn active" type="button">
													Critical
												</button>
												<button className="filter-btn" type="button">
													Warning
												</button>
												<button className="filter-btn" type="button">
													Info
												</button>
											</div>
										</div>
										<div>
											<p className="filter-label">Device Type</p>
											<div className="filter-group">
												<button className="filter-btn active" type="button">
													Light
												</button>
												<button className="filter-btn" type="button">
													CCTV
												</button>
												<button className="filter-btn" type="button">
													Solar
												</button>
											</div>
										</div>
										<div>
											<p className="filter-label">Region</p>
											<div className="filter-group">
												<button className="filter-btn active" type="button">
													Colombo
												</button>
												<button className="filter-btn" type="button">
													Kandy
												</button>
												<button className="filter-btn" type="button">
													Galle
												</button>
											</div>
										</div>
										<div>
											<p className="filter-label">Status</p>
											<div className="filter-group">
												<button className="filter-btn active" type="button">
													Open
												</button>
												<button className="filter-btn" type="button">
													Resolved
												</button>
											</div>
										</div>
										<div>
											<p className="filter-label">Time range</p>
											<div className="filter-group">
												<button className="filter-btn active" type="button">
													Last 1h
												</button>
												<button className="filter-btn" type="button">
													24h
												</button>
												<button className="filter-btn" type="button">
													7d
												</button>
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
												<svg viewBox="0 0 360 140" role="img" aria-label="Alerts by severity">
													<rect x="30" y="40" width="50" height="90" rx="10" className="bar critical" />
													<rect x="110" y="60" width="50" height="70" rx="10" className="bar warning" />
													<rect x="190" y="80" width="50" height="50" rx="10" className="bar info" />
													<rect x="270" y="55" width="50" height="75" rx="10" className="bar resolved" />
												</svg>
											</div>
											<div className="chart-shell">
												<svg viewBox="0 0 360 140" role="img" aria-label="Alerts over time">
													<path
														d="M10 110 L60 92 L110 96 L160 70 L210 78 L260 62 L310 75 L350 50"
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
												<p>Last updated: 3 seconds ago</p>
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
										{alertRows.map((alert) => (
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
													<button type="button">View device</button>
													<button type="button">Resolve</button>
													<button type="button">Ack</button>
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
														<li>Status: {selectedAlert.status}</li>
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Uptime over time">
												<path d="M10 100 L60 82 L110 70 L160 72 L210 64 L260 55 L310 48 L350 42" className="chart-line" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Downtime per device">
												<rect x="30" y="50" width="50" height="80" rx="10" className="bar warning" />
												<rect x="110" y="70" width="50" height="60" rx="10" className="bar warning" />
												<rect x="190" y="30" width="50" height="100" rx="10" className="bar warning" />
												<rect x="270" y="65" width="50" height="65" rx="10" className="bar warning" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Online vs offline">
												<rect x="40" y="40" width="70" height="90" rx="10" className="bar resolved" />
												<rect x="40" y="100" width="70" height="30" rx="10" className="bar critical" />
												<rect x="160" y="35" width="70" height="95" rx="10" className="bar resolved" />
												<rect x="160" y="105" width="70" height="25" rx="10" className="bar critical" />
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Energy Consumption Analytics</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Energy over time">
												<path d="M10 120 L60 100 L110 92 L160 70 L210 60 L260 55 L310 42 L350 30" className="chart-line" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 200 140" role="img" aria-label="Energy by device type">
												<circle cx="70" cy="70" r="48" fill="#24b47e" opacity="0.7" />
												<circle cx="130" cy="70" r="38" fill="#c07f12" opacity="0.7" />
												<circle cx="100" cy="95" r="30" fill="#d93f3f" opacity="0.7" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Energy by region">
												<rect x="30" y="40" width="50" height="90" rx="10" className="bar" />
												<rect x="110" y="60" width="50" height="70" rx="10" className="bar" />
												<rect x="190" y="30" width="50" height="100" rx="10" className="bar" />
												<rect x="270" y="70" width="50" height="60" rx="10" className="bar" />
											</svg>
										</div>
									</div>
									<div className="report-card">
										<header className="card-header">
											<h3>Alert & Incident Reports</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Alerts by severity">
												<rect x="30" y="40" width="60" height="90" rx="10" className="bar critical" />
												<rect x="120" y="60" width="60" height="70" rx="10" className="bar warning" />
												<rect x="210" y="80" width="60" height="50" rx="10" className="bar info" />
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Temperature trends">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Maintenance frequency">
												<rect x="30" y="60" width="60" height="70" rx="10" className="bar" />
												<rect x="120" y="40" width="60" height="90" rx="10" className="bar" />
												<rect x="210" y="70" width="60" height="60" rx="10" className="bar" />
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Compliance trend">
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

								<section className="region-map">
									<header className="card-header">
										<h3>Interactive Region Map</h3>
									</header>
									<div className="filter-row">
										<div className="filter-group">
											<button type="button" className="filter-btn active">Light Boards</button>
											<button type="button" className="filter-btn">CCTV</button>
											<button type="button" className="filter-btn">Solar</button>
											<button type="button" className="filter-btn">Energy Flow</button>
										</div>
									</div>
									<div className="region-map-canvas" role="img" aria-label="Region map">
										<button
											type="button"
											className="region-polygon green"
											style={{ top: "20%", left: "30%" }}
											onClick={() => setSelectedRegion("Colombo")}
										>
											<span>Colombo</span>
										</button>
										<button
											type="button"
											className="region-polygon yellow"
											style={{ top: "42%", left: "44%" }}
											onClick={() => setSelectedRegion("Kandy")}
										>
											<span>Kandy</span>
										</button>
										<button
											type="button"
											className="region-polygon red"
											style={{ top: "58%", left: "36%" }}
											onClick={() => setSelectedRegion("Galle")}
										>
											<span>Galle</span>
										</button>
									</div>
									<div className="region-legend">
										<span className="legend-chip green">Healthy</span>
										<span className="legend-chip yellow">Warning</span>
										<span className="legend-chip red">Critical</span>
									</div>
								</section>

								<div className="region-columns-3">
									<div className="region-card">
										<header className="card-header">
											<h3>Device Distribution by Region</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Device distribution">
												<rect x="30" y="40" width="50" height="90" rx="10" className="bar" />
												<rect x="110" y="55" width="50" height="75" rx="10" className="bar warning" />
												<rect x="190" y="65" width="50" height="65" rx="10" className="bar resolved" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 200 140" role="img" aria-label="Device type split">
												<circle cx="70" cy="70" r="48" fill="#24b47e" opacity="0.7" />
												<circle cx="130" cy="70" r="38" fill="#c07f12" opacity="0.7" />
												<circle cx="100" cy="95" r="30" fill="#d93f3f" opacity="0.7" />
											</svg>
										</div>
									</div>

									<div className="region-card">
										<header className="card-header">
											<h3>Energy Analytics by Region</h3>
										</header>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Energy flow">
												<rect x="30" y="50" width="60" height="80" rx="10" className="bar" />
												<rect x="120" y="40" width="60" height="90" rx="10" className="bar warning" />
												<rect x="210" y="65" width="60" height="65" rx="10" className="bar resolved" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Generation vs usage">
												<path d="M10 115 L60 94 L110 92 L160 74 L210 78 L260 64 L310 58 L350 50" className="chart-line" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Cost vs efficiency">
												<circle cx="60" cy="90" r="8" fill="#24b47e" />
												<circle cx="120" cy="70" r="8" fill="#c07f12" />
												<circle cx="200" cy="60" r="8" fill="#d93f3f" />
												<circle cx="280" cy="85" r="8" fill="#0b2b26" />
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
												<svg viewBox="0 0 360 140" role="img" aria-label="Incident timeline">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Security timeline">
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
												<svg viewBox="0 0 360 140" role="img" aria-label="Region energy">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Health line">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Motion timeline">
												<path d="M10 110 L60 98 L110 88 L160 80 L210 76 L260 70 L310 60 L350 55" className="chart-line" />
											</svg>
										</div>
										<div className="heatmap">
											{Array.from({ length: 15 }).map((_, idx) => (
												<span key={`cctv-heat-${idx}`} className={`heat-cell level-${(idx % 5) + 1}`} />
											))}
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

									<div className="cctv-card">
										<header className="card-header">
											<h3>Region & Camera Map View</h3>
										</header>
										<div className="map-frame">
											<div className="map-canvas" role="img" aria-label="CCTV map" />
											<div className="map-pin green" style={{ top: "38%", left: "46%" }} />
											<div className="map-pin orange" style={{ top: "55%", left: "52%" }} />
											<div className="map-pin red" style={{ top: "62%", left: "50%" }} />
										</div>
										<div className="filter-row">
											<div className="filter-group">
												<button type="button" className="filter-btn active">All Regions</button>
												<button type="button" className="filter-btn">Colombo</button>
												<button type="button" className="filter-btn">Kandy</button>
											</div>
											<div className="filter-group">
												<button type="button" className="filter-btn">Live</button>
												<button type="button" className="filter-btn">Offline</button>
												<button type="button" className="filter-btn">Alert</button>
											</div>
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Live power output">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Hourly production">
												<path d="M10 120 L60 102 L110 95 L160 70 L210 62 L260 58 L310 46 L350 36" className="chart-line" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 360 140" role="img" aria-label="Daily kWh">
												<rect x="30" y="70" width="50" height="60" rx="10" className="bar" />
												<rect x="110" y="40" width="50" height="90" rx="10" className="bar" />
												<rect x="190" y="80" width="50" height="50" rx="10" className="bar" />
												<rect x="270" y="30" width="50" height="100" rx="10" className="bar" />
											</svg>
										</div>
									</div>

									<div className="solar-card">
										<header className="card-header">
											<h3>Region & Solar Farm Map</h3>
										</header>
										<div className="map-frame">
											<div className="map-canvas" role="img" aria-label="Solar map" />
											<div className="map-pin green" style={{ top: "38%", left: "46%" }} />
											<div className="map-pin orange" style={{ top: "55%", left: "50%" }} />
											<div className="map-pin red" style={{ top: "62%", left: "54%" }} />
										</div>
										<div className="filter-row">
											<div className="filter-group">
												<button type="button" className="filter-btn active">All Regions</button>
												<button type="button" className="filter-btn">Colombo</button>
												<button type="button" className="filter-btn">Kandy</button>
											</div>
											<div className="filter-group">
												<button type="button" className="filter-btn">Active</button>
												<button type="button" className="filter-btn">Offline</button>
												<button type="button" className="filter-btn">Alerts</button>
											</div>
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Battery trend">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Battery trend">
												<path d="M10 120 L60 110 L110 108 L160 98 L210 92 L260 85 L310 80 L350 72" className="chart-line battery" />
											</svg>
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
												<svg viewBox="0 0 360 140" role="img" aria-label="Sensor history">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Health trend">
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Daily kWh">
												<rect x="30" y="60" width="50" height="70" rx="10" className="bar" />
												<rect x="110" y="40" width="50" height="90" rx="10" className="bar" />
												<rect x="190" y="80" width="50" height="50" rx="10" className="bar" />
												<rect x="270" y="30" width="50" height="100" rx="10" className="bar" />
											</svg>
										</div>
										<div className="chart-shell">
											<svg viewBox="0 0 200 140" role="img" aria-label="Grid vs solar">
												<circle cx="70" cy="70" r="48" fill="#24b47e" opacity="0.7" />
												<circle cx="130" cy="70" r="38" fill="#c07f12" opacity="0.7" />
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

									<section className="lightboard-card">
										<header className="card-header">
											<h3>Region & Zone Mapping</h3>
										</header>
										<div className="map-frame">
											<div className="map-canvas" role="img" aria-label="Light board map" />
											<div className="map-pin green" style={{ top: "35%", left: "48%" }} />
											<div className="map-pin orange" style={{ top: "52%", left: "44%" }} />
											<div className="map-pin red" style={{ top: "62%", left: "52%" }} />
										</div>
										<div className="filter-row">
											<div className="filter-group">
												<button type="button" className="filter-btn active">All Regions</button>
												<button type="button" className="filter-btn">Colombo</button>
												<button type="button" className="filter-btn">Kandy</button>
											</div>
											<div className="filter-group">
												<button type="button" className="filter-btn">Healthy</button>
												<button type="button" className="filter-btn">Warning</button>
												<button type="button" className="filter-btn">Offline</button>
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
												<svg viewBox="0 0 360 140" role="img" aria-label="Uptime timeline">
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
												<button type="button">Restart</button>
												<button type="button">Enable/Disable</button>
												<button type="button">View Logs</button>
												<button type="button">Assign</button>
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
														<li>Temperature: 31°C</li>
														<li>Battery: 76%</li>
														<li>Uptime: 96%</li>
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
															<strong>79%</strong>
														</button>
														<button className="legend-row" type="button">
															<span className="legend-dot offline" />
															Offline
															<strong>16%</strong>
														</button>
														<button className="legend-row" type="button">
															<span className="legend-dot warning" />
															Warning
															<strong>5%</strong>
														</button>
													</div>
												</div>
											</section>

											<section className="dashboard-card">
												<header className="card-header">
													<h3>Uptime & Downtime Stats</h3>
												</header>
												<div className="chart-shell">
													<svg viewBox="0 0 360 140" role="img" aria-label="Uptime stats">
														<rect x="30" y="30" width="50" height="90" rx="10" className="bar primary" />
														<rect x="110" y="50" width="50" height="70" rx="10" className="bar secondary" />
														<rect x="190" y="20" width="50" height="100" rx="10" className="bar primary" />
														<rect x="270" y="65" width="50" height="55" rx="10" className="bar secondary" />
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
										<p className="map-caption">
											Focus fixed on Sri Lanka only.
										</p>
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
											<svg viewBox="0 0 360 140" role="img" aria-label="Energy usage">
												<path
													d="M10 120 L60 90 L110 100 L160 70 L210 78 L260 50 L310 60 L350 38"
												className="chart-line"
											/>
												<path
													d="M10 120 L60 105 L110 110 L160 90 L210 100 L260 80 L310 90 L350 70"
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
										<svg viewBox="0 0 360 140" role="img" aria-label="Health trends">
											<path
												d="M10 95 L60 88 L110 80 L160 85 L210 70 L260 74 L310 60 L350 58"
											className="chart-line temp"
										/>
											<path
												d="M10 120 L60 110 L110 105 L160 100 L210 92 L260 90 L310 86 L350 78"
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
										<button type="button" className="filter-btn">View region stats</button>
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
									<button type="button" className="primary-btn">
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
