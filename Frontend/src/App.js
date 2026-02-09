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
		children: [
			"Overview",
			"List",
			"Map",
			"Alerts",
			"Maintenance",
			"Energy",
		],
	},
	{
		id: "cctv-cameras",
		name: "CCTV Cameras",
		title: "CCTV Cameras",
		subtitle: "Live camera overview",
		icon: "/assets/cctv-sb.png",
		children: [
			"Overview",
			"List",
			"Map",
			"Alerts",
			"Maintenance / Firmware",
		],
	},
	{
		id: "solar-sensors",
		name: "Solar Sensors",
		title: "Solar Sensors",
		subtitle: "Track solar input",
		icon: "/assets/solar-sb.png",
		children: ["Overview", "List", "Map", "Alerts", "Energy Stats"],
	},
	{
		id: "region-analytics",
		name: "Region Analytics",
		title: "Region Analytics",
		subtitle: "Compare regional trends",
		icon: "/assets/region-sb.png",
	},
	{
		id: "user-settings",
		name: "User Settings",
		title: "User Settings",
		subtitle: "Manage access and roles",
		icon: "/assets/user-sb.png",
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
							<div className="profile">
								<div className="avatar">SG</div>
								<div className="profile-text">
									<span>Eco Admin</span>
									<small>Operator</small>
								</div>
							</div>
						</div>
					</nav>

					<div className="panel-body">
						<div className="overview-grid">
							<div className="overview-cards">
								{overviewCards.map((card) => (
									<div key={card.label} className="overview-card">
										<div className="overview-card-header">
											<p className="overview-label">{card.label}</p>
											{card.icon ? (
												<span className="overview-icon" aria-hidden="true">
													{card.icon}
												</span>
											) : null}
										</div>
										<p className="overview-value">{card.value}</p>
									</div>
								))}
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
									<h3>Device Status Breakdown</h3>
									<span className="card-subtitle">
										StatusPieChart
									</span>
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
								<p className="card-note">Shows system health at a glance.</p>
							</section>

							<section className="dashboard-card">
								<header className="card-header">
									<h3>Alerts Snapshot Panel ⚠️</h3>
									<span className="card-subtitle">RecentAlerts</span>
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
											<span className={`severity ${alert.severity.toLowerCase()}`}>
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
								<p className="card-note">
									Shows real-time incident monitoring.
								</p>
							</section>

							<section className="dashboard-card span-2">
								<header className="card-header">
									<h3>Energy Usage Overview ⚡</h3>
									<span className="card-subtitle">EnergyLineChart</span>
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
								<p className="card-note">
									Shows cost and sustainability awareness.
								</p>
							</section>

							<section className="dashboard-card span-2">
								<header className="card-header">
									<h3>Temperature & Battery Trends 🌡️🔋</h3>
									<span className="card-subtitle">HealthTrendsChart</span>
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
								<p className="card-note">
									Shows predictive maintenance thinking.
								</p>
							</section>

							<section className="dashboard-card">
								<header className="card-header">
									<h3>Device Type Summary</h3>
									<span className="card-subtitle">DeviceTypeCards</span>
								</header>
								<div className="device-type-grid">
									{deviceTypes.map((device) => (
										<div key={device.name} className="mini-card">
											<div className="mini-card-title">
												<span>{device.icon}</span>
												<strong>{device.name}</strong>
											</div>
											<p>Total: {device.total}</p>
											<p>Online: {device.onlinePct}%</p>
											<p>Offline: {device.offline}</p>
										</div>
									))}
								</div>
								<p className="card-note">
									Shows multi-device system design.
								</p>
							</section>

							<section className="dashboard-card">
								<header className="card-header">
									<h3>Region Health Snapshot 🗺️</h3>
									<span className="card-subtitle">RegionSummary</span>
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
								<p className="card-note">
									Shows scalability and geography.
								</p>
							</section>

							<section className="dashboard-card span-2">
								<header className="card-header">
									<h3>Uptime & Downtime Stats ⏱️</h3>
									<span className="card-subtitle">UptimeBarChart</span>
								</header>
								<div className="chart-shell">
									<svg viewBox="0 0 360 140" role="img" aria-label="Uptime stats">
										<rect x="30" y="30" width="50" height="90" rx="10" className="bar primary" />
										<rect x="110" y="50" width="50" height="70" rx="10" className="bar secondary" />
										<rect x="190" y="20" width="50" height="100" rx="10" className="bar primary" />
										<rect x="270" y="65" width="50" height="55" rx="10" className="bar secondary" />
									</svg>
								</div>
								<p className="card-note">
									Shows reliability engineering mindset.
								</p>
							</section>

							<section className="dashboard-card span-2 last-updated">
								<header className="card-header">
									<h3>Last Updated Indicator 🔄</h3>
									<span className="card-subtitle">LastUpdated</span>
								</header>
								<div className="sync-row">
									<span className="live-dot" aria-hidden="true" />
									<p>Last synced: 5 seconds ago</p>
								</div>
								<p className="card-note">Makes it feel real-time.</p>
							</section>
						</div>
					</div>
				</section>
			</main>
		</div>
	);
}

export default App;
