import { useState } from "react";
import "./App.css";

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
						<div className="stat-grid">
							<div className="stat-card">
								<p className="stat-label">Active Nodes</p>
								<p className="stat-value">128</p>
								<p className="stat-note">+6% since last week</p>
							</div>
							<div className="stat-card">
								<p className="stat-label">Energy Draw</p>
								<p className="stat-value">42.7 kWh</p>
								<p className="stat-note">Peak at 14:20</p>
							</div>
							<div className="stat-card">
								<p className="stat-label">Alerts</p>
								<p className="stat-value">5</p>
								<p className="stat-note">2 need review</p>
							</div>
						</div>

						<div className="panel-shelf">
							<div className="panel-block">
								<h2>Device Health</h2>
								<div className="meter">
									<div className="meter-fill" />
								</div>
								<p className="panel-caption">
									System stability holding at 88% with steady cooling.
								</p>
							</div>
							<div className="panel-block">
								<h2>Alerts Feed</h2>
								<ul className="feed">
									<li>North line sensor recalibrated</li>
									<li>EcoPump 3: filter cycle complete</li>
									<li>Greenhouse B: humidity rising</li>
								</ul>
							</div>
						</div>
					</div>
				</section>
			</main>
		</div>
	);
}

export default App;
