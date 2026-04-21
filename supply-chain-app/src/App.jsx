import { useEffect, useMemo, useState, useCallback } from "react";
import MapView from "./MapView";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [alertsData, setAlertsData] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [shipmentFilter, setShipmentFilter] = useState("All");

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [activePage, setActivePage] = useState("Dashboard");

  const [dashboardData, setDashboardData] = useState({
    status: "Running...", route: "Delhi → Amritsar",
    weather: "Loading...", risk: 0,
    delayProbability: "0%", eta: "Calculating...", rerouted: "No",
  });

  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [shipments, setShipments] = useState([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [partners, setPartners] = useState([]);
  const [partnersLoading, setPartnersLoading] = useState(false);

  const [securityData, setSecurityData] = useState({
    overview: {}, suspiciousActivities: [], blockedFiles: [],
  });

  const [analyticsData, setAnalyticsData] = useState({
    statusDistribution: [], priorityDistribution: [], partnerStatus: [], insights: [],
  });
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const [shipmentForm, setShipmentForm] = useState({
    cargo: "", mode: "", client: "", origin: "",
    destination: "", eta: "", priority: "Medium", status: "Booked",
  });

  const [partnerForm, setPartnerForm] = useState({
    name: "", type: "", contact: "", region: "",
    rating: "", onTimeRate: "", status: "Active",
  });

  const [shipmentSubmitting, setShipmentSubmitting] = useState(false);
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);
  const [editingShipmentId, setEditingShipmentId] = useState(null);
  const [editingPartnerId, setEditingPartnerId] = useState(null);
  const [selectedShipmentId, setSelectedShipmentId] = useState(null);
  const [aiData, setAiData] = useState({ risk: null, delay: null });
  const [aiLoading, setAiLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [confirmModal, setConfirmModal] = useState({ open: false, message: "", onConfirm: null });

  const tradeDetails = {
    tradeType: "Domestic + Export Ready", invoice: "Uploaded",
    packingList: "Verified", customsBroker: "Trust Customs LLP",
    compliance: "Completed", exportMode: "Sea / Air Supported",
    insurance: "Active", hsCode: "847130",
  };

  const allMenuItems = [
    "Dashboard", "Shipments", "Partners", "Import / Export",
    "Analytics", "Security Center", "Alerts", "Settings",
  ];

  const rolePermissions = {
    Admin: allMenuItems,
    "Operations Manager": ["Dashboard","Shipments","Partners","Import / Export","Analytics","Alerts"],
    "Security Analyst": ["Dashboard","Security Center","Alerts","Analytics","Settings"],
    Viewer: ["Dashboard","Shipments","Partners","Alerts"],
  };

  // FIXED: memoized so reference is stable across renders
  const allowedMenuItems = useMemo(
    () => (user ? rolePermissions[user.role] || ["Dashboard"] : []),
    [user]
  );

  const suspiciousActivities = securityData.suspiciousActivities || [];
  const blockedFiles = securityData.blockedFiles || [];

  const securityAlerts = [
    { title: "Repeated reroute requests detected", severity: "High", source: "Fraud Engine", time: "2 min ago" },
    { title: "Blocked executable file upload", severity: "Critical", source: "File Scanner", time: "9 min ago" },
    { title: "Login from unrecognized device", severity: "Medium", source: "Activity Monitor", time: "15 min ago" },
  ];

  const securityStats = [
    { title: "Fraud Score", value: securityData.overview?.fraudScore || "N/A", accent: "rose" },
    { title: "Threat Level", value: securityData.overview?.threatLevel || "N/A", accent: "amber" },
    { title: "Suspicious Events", value: securityData.overview?.suspiciousEvents || "0", accent: "orange" },
    { title: "Blocked Files", value: securityData.overview?.blockedFiles || "0", accent: "red" },
    { title: "Safe Upload Rate", value: securityData.overview?.safeUploadRate || "N/A", accent: "green" },
    { title: "Last Audit", value: securityData.overview?.lastAudit || "N/A", accent: "blue" },
  ];

  const stats = useMemo(() => [
    { title: "Active Shipments", value: String(dashboardSummary?.totalShipments ?? shipments.length), accent: "green" },
    { title: "Live Risk Score", value: String(dashboardData.risk), accent: "amber" },
    { title: "Delay Probability", value: dashboardData.delayProbability, accent: "rose" },
    { title: "ETA", value: dashboardData.eta, accent: "cyan" },
  ], [dashboardData.risk, dashboardData.delayProbability, dashboardData.eta, shipments.length, dashboardSummary]);

  // Filtered shipments — search + status filter
  const filteredShipments = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return shipments.filter((s) => {
      const matchesSearch = !q ||
        s.cargo?.toLowerCase().includes(q) ||
        s.client?.toLowerCase().includes(q) ||
        s.origin?.toLowerCase().includes(q) ||
        s.destination?.toLowerCase().includes(q) ||
        s.mode?.toLowerCase().includes(q);
      const matchesFilter = shipmentFilter === "All" || s.status === shipmentFilter;
      return matchesSearch && matchesFilter;
    });
  }, [shipments, searchQuery, shipmentFilter]);

  // Filtered partners — search
  const filteredPartners = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return partners;
    return partners.filter((p) =>
      p.name?.toLowerCase().includes(q) ||
      p.type?.toLowerCase().includes(q) ||
      p.region?.toLowerCase().includes(q) ||
      p.contact?.toLowerCase().includes(q)
    );
  }, [partners, searchQuery]);

  const resetShipmentForm = () => {
    setShipmentForm({ cargo:"",mode:"",client:"",origin:"",destination:"",eta:"",priority:"Medium",status:"Booked" });
    setEditingShipmentId(null);
  };
  const resetPartnerForm = () => {
    setPartnerForm({ name:"",type:"",contact:"",region:"",rating:"",onTimeRate:"",status:"Active" });
    setEditingPartnerId(null);
  };

  function showToast(message, type = "success") {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "success" }), 3000);
  }
  function openConfirm(message, onConfirm) {
    setConfirmModal({ open: true, message, onConfirm });
  }
  function closeConfirm() {
    setConfirmModal({ open: false, message: "", onConfirm: null });
  }

  // FIXED: useCallback so token is always current
  const getAuthHeaders = useCallback((includeJson = false) => {
    const headers = {};
    if (includeJson) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [token]);

  async function fetchAlerts() {
    try {
      const res = await fetch(`${API_BASE}/alerts`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch alerts");
      setAlertsData(data);
    } catch (err) { console.error("Alerts fetch failed:", err); }
  }

  async function fetchShipments() {
    try {
      setShipmentsLoading(true);
      const res = await fetch(`${API_BASE}/shipments`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch shipments");
      setShipments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Shipments fetch failed:", err);
      showToast("Failed to fetch shipments", "error");
    } finally { setShipmentsLoading(false); }
  }

  async function fetchPartners() {
    try {
      setPartnersLoading(true);
      const res = await fetch(`${API_BASE}/partners`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch partners");
      setPartners(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Partners fetch failed:", err);
      showToast("Failed to fetch partners", "error");
    } finally { setPartnersLoading(false); }
  }

  async function fetchDashboardSummary() {
    if (!token) return;
    try {
      setDashboardLoading(true);
      const res = await fetch(`${API_BASE}/dashboard/summary`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch dashboard summary");
      setDashboardSummary(data);
    } catch (err) {
      console.error("Dashboard summary fetch failed:", err);
      setDashboardSummary(null);
    } finally { setDashboardLoading(false); }
  }

  async function fetchSecurityData() {
    if (!token || !user || !allowedMenuItems.includes("Security Center")) return;
    try {
      const res = await fetch(`${API_BASE}/security`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Security fetch failed");
      setSecurityData(data);
    } catch (err) {
      console.error("Security fetch failed:", err);
    }
  }

  async function fetchAIInsights(shipmentId) {
    try {
      setAiLoading(true);
      const [riskRes, delayRes] = await Promise.all([
        fetch(`${API_BASE}/ai/shipment/${shipmentId}/risk`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/ai/shipment/${shipmentId}/delay`, { headers: getAuthHeaders() }),
      ]);
      const riskData = await riskRes.json();
      const delayData = await delayRes.json();
      if (!riskRes.ok || !delayRes.ok) { showToast("Failed to fetch AI insights","error"); return; }
      setAiData({ risk: riskData, delay: delayData });
    } catch (error) {
      console.error(error); showToast("AI fetch failed","error");
    } finally { setAiLoading(false); }
  }

  async function fetchAnalyticsData() {
    if (!token) return;
    try {
      setAnalyticsLoading(true);
      const [statusRes, priorityRes, partnerRes, insightsRes] = await Promise.all([
        fetch(`${API_BASE}/analytics/status-distribution`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/analytics/priority-distribution`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/analytics/partner-status`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/analytics/insights`, { headers: getAuthHeaders() }),
      ]);
      const [statusData, priorityData, partnerData, insightsData] = await Promise.all([
        statusRes.json(), priorityRes.json(), partnerRes.json(), insightsRes.json(),
      ]);
      if (!statusRes.ok || !priorityRes.ok || !partnerRes.ok || !insightsRes.ok)
        throw new Error("Failed to fetch analytics");
      setAnalyticsData({
        statusDistribution: Array.isArray(statusData) ? statusData : [],
        priorityDistribution: Array.isArray(priorityData) ? priorityData : [],
        partnerStatus: Array.isArray(partnerData) ? partnerData : [],
        insights: Array.isArray(insightsData) ? insightsData : [],
      });
    } catch (error) {
      console.error("Analytics fetch failed:", error);
      showToast("Failed to fetch analytics","error");
    } finally { setAnalyticsLoading(false); }
  }

  async function fetchAuditLogs() {
    try {
      setAuditLoading(true);
      const res = await fetch(`${API_BASE}/audit`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load audit logs");
      setAuditLogs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Audit logs fetch failed:", error);
      showToast("Failed to load audit logs","error");
    } finally { setAuditLoading(false); }
  }

  useEffect(() => { fetchShipments(); fetchPartners(); }, []);

  useEffect(() => {
    if (!token) {
      setUser(null); setDashboardSummary(null);
      setSecurityData({ overview:{}, suspiciousActivities:[], blockedFiles:[] });
      setAiData({ risk:null, delay:null }); setSelectedShipmentId(null);
      setAnalyticsData({ statusDistribution:[], priorityDistribution:[], partnerStatus:[], insights:[] });
      setAuditLogs([]); setAuthLoading(false); return;
    }
    setAuthLoading(true);
    fetch(`${API_BASE}/auth/me`, { headers: getAuthHeaders() })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Session invalid");
        setUser(data);
        setActivePage((currentPage) => {
          const allowed = rolePermissions[data.role] || ["Dashboard"];
          return allowed.includes(currentPage) ? currentPage : allowed[0];
        });
      })
      .catch((err) => {
        console.error("Auth me failed:", err);
        localStorage.removeItem("token"); setToken(""); setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [token]);

  // FIXED: single effect, stable allowedMenuItems reference
  useEffect(() => {
    if (user && allowedMenuItems.length > 0 && !allowedMenuItems.includes(activePage)) {
      setActivePage(allowedMenuItems[0]);
    }
  }, [user, activePage, allowedMenuItems]);

  useEffect(() => {
    if (token && user) {
      fetchDashboardSummary(); fetchAnalyticsData(); fetchAlerts();
    }
  }, [token, user]);

  // FIXED: security only fetches when entering Security Center page
  useEffect(() => {
    if (activePage === "Security Center" && token && user) {
      fetchSecurityData();
      fetchAuditLogs();
    }
  }, [activePage, token, user]);

  async function handleLogin(e) {
    e.preventDefault();
    if (!loginForm.email.trim() || !loginForm.password.trim()) {
      showToast("Please enter email and password","error"); return;
    }
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST", 
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ email: loginForm.email.trim(), password: loginForm.password }),
      });
      const data = await response.json();
      if (!response.ok) { 
        const errorMsg = data.details 
          ? data.details.map(d => d.msg).join(", ")
          : data.error || "Login failed";
        showToast(errorMsg, "error"); 
        return; 
      }
      localStorage.setItem("token", data.token);
      setToken(data.token); 
      setUser(data.user);
      setActivePage(rolePermissions[data.user.role]?.[0] || "Dashboard");
      setLoginForm({ email:"", password:"" });
      showToast("Login successful","success");
    } catch (error) {
      console.error("Login error:", error); 
      showToast("Cannot connect to backend. Make sure the server is running on port 5000.","error");
    }
  }

  function handleLogout() {
    localStorage.removeItem("token"); setToken(""); setUser(null);
    setDashboardSummary(null); setAlertsData([]); setAuditLogs([]);
    setAnalyticsData({ statusDistribution:[], priorityDistribution:[], partnerStatus:[], insights:[] });
    setLoginForm({ email:"", password:"" }); setActivePage("Dashboard");
    setAiData({ risk:null, delay:null }); setSelectedShipmentId(null);
    resetShipmentForm(); resetPartnerForm();
    showToast("Logged out successfully","info");
  }

  async function handleCreateOrUpdateShipment(e) {
    e.preventDefault();
    // Basic validation
    if (!shipmentForm.cargo.trim() || !shipmentForm.origin.trim() || !shipmentForm.destination.trim()) {
      showToast("Cargo, origin and destination are required","error"); return;
    }
    try {
      setShipmentSubmitting(true);
      const isEditing = editingShipmentId !== null;
      const url = isEditing ? `${API_BASE}/shipments/${editingShipmentId}` : `${API_BASE}/shipments`;
      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify(shipmentForm),
      });
      const data = await response.json();
      if (!response.ok) { showToast(data.error || `Failed to ${isEditing?"update":"create"} shipment`,"error"); return; }
      if (isEditing) {
        setShipments((prev) => prev.map((s) => s.id === editingShipmentId ? data : s));
        showToast("Shipment updated successfully","success");
      } else {
        setShipments((prev) => [data, ...prev]);
        showToast("Shipment created successfully","success");
      }
      resetShipmentForm();
      await fetchDashboardSummary(); await fetchAnalyticsData();
    } catch (error) {
      console.error(error); showToast("Backend connection failed","error");
    } finally { setShipmentSubmitting(false); }
  }

  function handleEditShipment(shipment) {
    setEditingShipmentId(shipment.id);
    setShipmentForm({
      cargo: shipment.cargo||"", mode: shipment.mode||"", client: shipment.client||"",
      origin: shipment.origin||"", destination: shipment.destination||"",
      eta: shipment.eta||"", priority: shipment.priority||"Medium", status: shipment.status||"Booked",
    });
    showToast("Shipment loaded for editing","info");
  }

  async function handleShipmentStatusUpdate(id, status) {
    try {
      const response = await fetch(`${API_BASE}/shipments/${id}/status`, {
        method: "PATCH", headers: getAuthHeaders(true), body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) { showToast(data.error || "Failed to update shipment","error"); return; }
      setShipments((prev) => prev.map((s) => s.id === id ? data : s));
      await fetchDashboardSummary(); await fetchAnalyticsData();
      showToast("Shipment status updated","success");
    } catch (error) {
      console.error(error); showToast("Failed to update shipment status","error");
    }
  }

  function handleDeleteShipment(id) {
    openConfirm("Delete this shipment?", async () => {
      try {
        const response = await fetch(`${API_BASE}/shipments/${id}`, {
          method: "DELETE", headers: getAuthHeaders(),
        });
        const data = await response.json();
        if (!response.ok) { showToast(data.error || "Failed to delete shipment","error"); return; }
        setShipments((prev) => prev.filter((s) => s.id !== id));
        if (editingShipmentId === id) resetShipmentForm();
        if (selectedShipmentId === id) { setSelectedShipmentId(null); setAiData({ risk:null,delay:null }); }
        await fetchDashboardSummary(); await fetchAnalyticsData();
        showToast("Shipment deleted successfully","success");
      } catch (error) {
        console.error(error); showToast("Failed to delete shipment","error");
      } finally { closeConfirm(); }
    });
  }

  async function handleCreateOrUpdatePartner(e) {
    e.preventDefault();
    if (!partnerForm.name.trim() || !partnerForm.type.trim()) {
      showToast("Partner name and type are required","error"); return;
    }
    try {
      setPartnerSubmitting(true);
      const isEditing = editingPartnerId !== null;
      const url = isEditing ? `${API_BASE}/partners/${editingPartnerId}` : `${API_BASE}/partners`;
      // FIXED: cast numeric fields before sending to PostgreSQL
      const payload = {
        ...partnerForm,
        rating: partnerForm.rating !== "" ? parseFloat(partnerForm.rating) : null,
        onTimeRate: partnerForm.onTimeRate !== "" ? Number(partnerForm.onTimeRate) : null,
      };
      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) { showToast(data.error || `Failed to ${isEditing?"update":"create"} partner`,"error"); return; }
      if (isEditing) {
        setPartners((prev) => prev.map((p) => p.id === editingPartnerId ? data : p));
        showToast("Partner updated successfully","success");
      } else {
        setPartners((prev) => [data, ...prev]);
        showToast("Partner created successfully","success");
      }
      resetPartnerForm();
      await fetchDashboardSummary(); await fetchAnalyticsData();
    } catch (error) {
      console.error(error); showToast("Backend connection failed","error");
    } finally { setPartnerSubmitting(false); }
  }

  function handleEditPartner(partner) {
    setEditingPartnerId(partner.id);
    setPartnerForm({
      name: partner.name||"", type: partner.type||"", contact: partner.contact||"",
      region: partner.region||"", rating: partner.rating??"",
      onTimeRate: partner.onTimeRate??"", status: partner.status||"Active",
    });
    showToast("Partner loaded for editing","info");
  }

  function handleDeletePartner(id) {
    openConfirm("Delete this partner?", async () => {
      try {
        const response = await fetch(`${API_BASE}/partners/${id}`, {
          method: "DELETE", headers: getAuthHeaders(),
        });
        const data = await response.json();
        if (!response.ok) { showToast(data.error || "Failed to delete partner","error"); return; }
        setPartners((prev) => prev.filter((p) => p.id !== id));
        if (editingPartnerId === id) resetPartnerForm();
        await fetchDashboardSummary(); await fetchAnalyticsData();
        showToast("Partner deleted successfully","success");
      } catch (error) {
        console.error(error); showToast("Failed to delete partner","error");
      } finally { closeConfirm(); }
    });
  }

  function handleOpenAIInsights(shipment) {
    setSelectedShipmentId(shipment.id);
    fetchAIInsights(shipment.id);
    setActivePage("Dashboard");
    showToast(`AI insights loaded for shipment #${shipment.id}`,"info");
  }

  if (authLoading) {
    return (
      <div className="login-shell">
        <div className="login-card">
          <div className="login-logo">🔐</div>
          <h1 className="login-title">Checking session...</h1>
          <p className="login-subtitle">Please wait while we verify your access.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="login-shell">
          <div className="login-card">
            <div className="login-logo">🚀</div>
            <h1 className="login-title">SupplyChain AI</h1>
            <p className="login-subtitle">
              Secure access to logistics intelligence, route monitoring, fraud defense, and operational control.
            </p>
            <form onSubmit={handleLogin} className="login-form">
              <div className="login-group">
                <label>Email</label>
                <input type="email" placeholder="Enter your email" value={loginForm.email}
                  onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))} />
              </div>
              <div className="login-group">
                <label>Password</label>
                <input type="password" placeholder="Enter your password" value={loginForm.password}
                  onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))} />
              </div>
              <button type="submit" className="login-button">Login</button>
            </form>
            <div className="login-role-hints">
              <div>Use your registered account credentials to access the dashboard.</div>
              <div>Example: <strong>dhruv@test.com</strong> / <strong>123456</strong></div>
            </div>
          </div>
        </div>
        {toast.show && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </>
    );
  }

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <div>
            <div className="logo-box">🚀</div>
            <h2 className="sidebar-title">SupplyChain AI</h2>
            <p className="sidebar-subtitle">Transit Intelligence Platform</p>
            <div className="user-role-card">
              <div className="user-role-name">{user.name}</div>
              <div className="user-role-badge">{user.role}</div>
            </div>
            <div className="menu-list">
              {allowedMenuItems.map((item) => (
                <button key={item} onClick={() => setActivePage(item)}
                  className={`menu-button ${activePage === item ? "active" : ""}`}>
                  {item}
                  {item === "Alerts" && alertsData.length > 0 && (
                    <span style={{
                      marginLeft: 8, background: "#ef4444", color: "white",
                      fontSize: 11, fontWeight: 700, padding: "2px 7px",
                      borderRadius: 999, verticalAlign: "middle",
                    }}>{alertsData.length}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="sidebar-footer">
            <div className="small-muted">System Health</div>
            <div className="healthy-text">Operational</div>
            <button className="logout-button" onClick={handleLogout}>Logout</button>
          </div>
        </aside>

        <main className="main-content">
          <header className="topbar">
            <div>
              <div className="page-title">{activePage}</div>
              <div className="page-subtitle">
                Unified visibility across shipment movement, logistics partners, trade workflows, and disruption intelligence.
              </div>
            </div>
            <div className="topbar-right">
              <input type="text" placeholder="Search shipment, partner, route..."
                className="search-input" value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)} />
              <div className="icon-button" onClick={() => setActivePage("Alerts")} title="Alerts">
                🔔
                {alertsData.length > 0 && (
                  <span className="notif-badge">{alertsData.length}</span>
                )}
              </div>
              <div className="profile-card">
                <div className="avatar">{user.name.slice(0,2).toUpperCase()}</div>
                <div>
                  <div className="profile-name">{user.name}</div>
                  <div className="profile-role">{user.role}</div>
                </div>
              </div>
            </div>
          </header>

          {user && !allowedMenuItems.includes(activePage) && (
            <SectionCard title="Access Denied" subtitle="You do not have permission to view this section.">
              <div className="alert-card severity-critical">
                <div className="alert-title">Restricted Area</div>
                <div>Your current role does not allow access to <strong>{activePage}</strong>.</div>
              </div>
            </SectionCard>
          )}

          {activePage === "Dashboard" && (
            <>
              <div className="metrics-grid">
                <MetricCard title="Total Shipments"  value={dashboardLoading ? "..." : dashboardSummary?.totalShipments ?? "0"} accent="green" />
                <MetricCard title="Delivered"        value={dashboardLoading ? "..." : dashboardSummary?.delivered ?? "0"} accent="blue" />
                <MetricCard title="In Transit"       value={dashboardLoading ? "..." : dashboardSummary?.inTransit ?? "0"} accent="purple" />
                <MetricCard title="Delayed"          value={dashboardLoading ? "..." : dashboardSummary?.delayed ?? "0"} accent="amber" />
                <MetricCard title="Partners"         value={dashboardLoading ? "..." : dashboardSummary?.totalPartners ?? "0"} accent="cyan" />
                <MetricCard title="Suspicious"       value={dashboardLoading ? "..." : dashboardSummary?.suspiciousActivities ?? "0"} accent="rose" />
                <MetricCard title="Blocked Files"    value={dashboardLoading ? "..." : dashboardSummary?.blockedFiles ?? "0"} accent="orange" />
              </div>

              <div className="metrics-grid section-gap">
                <MetricCard title="Status"            value={dashboardData.status} accent="green" />
                <MetricCard title="Route"             value={dashboardData.route} accent="blue" />
                <MetricCard title="Weather"           value={dashboardData.weather} accent="purple" />
                <MetricCard title="Risk Score"        value={dashboardData.risk} accent="amber" />
                <MetricCard title="Delay Probability" value={dashboardData.delayProbability} accent="rose" />
                <MetricCard title="ETA"               value={dashboardData.eta} accent="cyan" />
                <MetricCard title="Rerouted"          value={dashboardData.rerouted} accent="orange" />
              </div>

              <div className="section-gap">
                <SectionCard title="AI Risk Intelligence" subtitle="AI-powered risk scoring and delay prediction for the selected shipment.">
                  {!selectedShipmentId && (
                    <div className="empty-state-text">
                      Select a shipment and click <strong>AI Insights</strong> to view AI analysis.
                    </div>
                  )}
                  {selectedShipmentId && aiLoading && <div className="empty-state-text">Loading AI analysis...</div>}
                  {selectedShipmentId && !aiLoading && aiData.risk && aiData.delay && (
                    <div className="two-col-grid">
                      <div className="ai-panel">
                        <h3>Risk Analysis</h3>
                        <DetailRow label="Shipment ID" value={selectedShipmentId} />
                        <DetailRow label="Risk Score" value={aiData.risk.riskScore} />
                        <DetailRow label="Risk Level" value={aiData.risk.riskLevel} />
                        <div className="ai-list-wrap">
                          <div className="ai-list-title">Reasons</div>
                          <ul className="ai-list">
                            {aiData.risk.reasons?.map((r,i) => <li key={i}>{r}</li>)}
                          </ul>
                        </div>
                      </div>
                      <div className="ai-panel">
                        <h3>Delay Prediction</h3>
                        <DetailRow label="Delay Probability" value={`${aiData.delay.delayProbability}%`} />
                        <DetailRow label="Delay Risk" value={aiData.delay.delayRisk} />
                        <div className="ai-list-wrap">
                          <div className="ai-list-title">Factors</div>
                          <ul className="ai-list">
                            {aiData.delay.factors?.map((f,i) => <li key={i}>{f}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </SectionCard>
              </div>

              <div className="section-gap">
                <SectionCard title="Live Tracking Map" subtitle="Real-time route movement with dynamic intelligence.">
                  <MapView setDashboardData={setDashboardData} />
                </SectionCard>
              </div>
            </>
          )}

          {activePage === "Shipments" && (
            <div className="two-col-grid">
              <SectionCard
                title={editingShipmentId ? "Edit Shipment" : "Create Shipment"}
                subtitle={editingShipmentId ? "Update the selected shipment." : "Add a new shipment into the system."}>
                <form onSubmit={handleCreateOrUpdateShipment} className="login-form">
                  {[
                    { key:"cargo", label:"Cargo", placeholder:"Enter cargo type" },
                    { key:"mode",  label:"Mode",  placeholder:"Road / Air / Sea" },
                    { key:"client",label:"Client",placeholder:"Enter client name" },
                    { key:"origin",label:"Origin",placeholder:"Enter origin" },
                    { key:"destination",label:"Destination",placeholder:"Enter destination" },
                    { key:"eta",   label:"ETA",   placeholder:"e.g. 2h 35m" },
                  ].map(({ key, label, placeholder }) => (
                    <div className="login-group" key={key}>
                      <label>{label}</label>
                      <input type="text" value={shipmentForm[key]} placeholder={placeholder}
                        onChange={(e) => setShipmentForm((prev) => ({ ...prev, [key]: e.target.value }))} />
                    </div>
                  ))}
                  <div className="login-group">
                    <label>Priority</label>
                    <select value={shipmentForm.priority}
                      onChange={(e) => setShipmentForm((prev) => ({ ...prev, priority: e.target.value }))}>
                      <option>Low</option><option>Medium</option><option>High</option>
                    </select>
                  </div>
                  <div className="login-group">
                    <label>Status</label>
                    <select value={shipmentForm.status}
                      onChange={(e) => setShipmentForm((prev) => ({ ...prev, status: e.target.value }))}>
                      <option>Booked</option><option>In Transit</option>
                      <option>Delivered</option><option>Delayed</option>
                    </select>
                  </div>
                  <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                    <button type="submit" className="login-button" disabled={shipmentSubmitting}>
                      {shipmentSubmitting
                        ? (editingShipmentId ? "Updating..." : "Creating...")
                        : (editingShipmentId ? "Update Shipment" : "Create Shipment")}
                    </button>
                    {editingShipmentId && (
                      <button type="button" className="logout-button" onClick={resetShipmentForm}>Cancel</button>
                    )}
                  </div>
                </form>
              </SectionCard>

              <SectionCard title="Shipment Operations Table"
                subtitle="Track cargo, mode, client, origin, destination, ETA, and current status.">
                {/* Filter pills */}
                <div className="filter-pills">
                  {["All","Booked","In Transit","Delivered","Delayed"].map((f) => (
                    <button key={f} className={`filter-pill ${shipmentFilter===f?"active":""}`}
                      onClick={() => setShipmentFilter(f)}>{f}</button>
                  ))}
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th><th>Cargo</th><th>Mode</th><th>Client</th>
                        <th>Origin</th><th>Destination</th><th>ETA</th>
                        <th>Priority</th><th>Status</th><th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shipmentsLoading ? (
                        <tr><td colSpan="10" style={{textAlign:"center",color:"#94a3b8"}}>Loading shipments...</td></tr>
                      ) : filteredShipments.length === 0 ? (
                        <tr><td colSpan="10" style={{textAlign:"center",color:"#94a3b8"}}>
                          {searchQuery || shipmentFilter !== "All" ? "No matching shipments." : "No shipments yet."}
                        </td></tr>
                      ) : filteredShipments.map((s) => (
                        <tr key={s.id}>
                          <td>{s.id}</td><td>{s.cargo}</td><td>{s.mode}</td><td>{s.client}</td>
                          <td>{s.origin}</td><td>{s.destination}</td><td>{s.eta}</td>
                          <td>
                            <span className={`badge ${s.priority==="High"?"badge-danger":s.priority==="Medium"?"badge-warning":"badge-neutral"}`}>
                              {s.priority}
                            </span>
                          </td>
                          <td>
                            <select value={s.status}
                              onChange={(e) => handleShipmentStatusUpdate(s.id, e.target.value)}
                              className="table-select">
                              <option>Booked</option><option>In Transit</option>
                              <option>Delivered</option><option>Delayed</option>
                            </select>
                          </td>
                          <td>
                            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                              <button className="menu-button" onClick={() => handleEditShipment(s)}>Edit</button>
                              <button className="menu-button" onClick={() => handleOpenAIInsights(s)}>AI Insights</button>
                              <button className="danger-button" onClick={() => handleDeleteShipment(s.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            </div>
          )}

          {activePage === "Partners" && (
            <div className="two-col-grid">
              <SectionCard
                title={editingPartnerId ? "Edit Partner" : "Create Partner"}
                subtitle={editingPartnerId ? "Update the selected partner." : "Add a new logistics or delivery partner."}>
                <form onSubmit={handleCreateOrUpdatePartner} className="login-form">
                  {[
                    { key:"name",    label:"Name",    placeholder:"Partner name" },
                    { key:"type",    label:"Type",    placeholder:"Road Carrier / Air Freight / Sea Freight" },
                    { key:"contact", label:"Contact", placeholder:"Contact person" },
                    { key:"region",  label:"Region",  placeholder:"Region" },
                  ].map(({ key, label, placeholder }) => (
                    <div className="login-group" key={key}>
                      <label>{label}</label>
                      <input type="text" value={partnerForm[key]} placeholder={placeholder}
                        onChange={(e) => setPartnerForm((prev) => ({ ...prev, [key]: e.target.value }))} />
                    </div>
                  ))}
                  <div className="login-group">
                    <label>Rating</label>
                    <input type="number" step="0.1" min="0" max="5" value={partnerForm.rating} placeholder="4.8"
                      onChange={(e) => setPartnerForm((prev) => ({ ...prev, rating: e.target.value }))} />
                  </div>
                  <div className="login-group">
                    <label>On-Time Rate (%)</label>
                    <input type="number" min="0" max="100" value={partnerForm.onTimeRate} placeholder="93"
                      onChange={(e) => setPartnerForm((prev) => ({ ...prev, onTimeRate: e.target.value }))} />
                  </div>
                  <div className="login-group">
                    <label>Status</label>
                    <select value={partnerForm.status}
                      onChange={(e) => setPartnerForm((prev) => ({ ...prev, status: e.target.value }))}>
                      <option>Active</option><option>Review</option><option>Inactive</option>
                    </select>
                  </div>
                  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                    <button type="submit" className="login-button" disabled={partnerSubmitting}>
                      {partnerSubmitting
                        ? (editingPartnerId ? "Updating..." : "Creating...")
                        : (editingPartnerId ? "Update Partner" : "Create Partner")}
                    </button>
                    {editingPartnerId && (
                      <button type="button" className="logout-button" onClick={resetPartnerForm}>Cancel</button>
                    )}
                  </div>
                </form>
              </SectionCard>

              <SectionCard title="Delivery Partners Table"
                subtitle="Operational carriers, coverage, service level, and contact details.">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Partner</th><th>Type</th><th>Contact</th><th>Region</th>
                        <th>Rating</th><th>On-Time %</th><th>Status</th><th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partnersLoading ? (
                        <tr><td colSpan="8" style={{textAlign:"center",color:"#94a3b8"}}>Loading partners...</td></tr>
                      ) : filteredPartners.length === 0 ? (
                        <tr><td colSpan="8" style={{textAlign:"center",color:"#94a3b8"}}>
                          {searchQuery ? "No matching partners." : "No partners yet."}
                        </td></tr>
                      ) : filteredPartners.map((p) => (
                        <tr key={p.id || p.name}>
                          <td>{p.name}</td><td>{p.type}</td><td>{p.contact}</td><td>{p.region}</td>
                          <td>{p.rating}</td><td>{p.onTimeRate}</td>
                          <td>
                            <span className={`badge ${p.status==="Active"?"badge-success":p.status==="Review"?"badge-warning":"badge-neutral"}`}>
                              {p.status}
                            </span>
                          </td>
                          <td>
                            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                              <button className="menu-button" onClick={() => handleEditPartner(p)}>Edit</button>
                              <button className="danger-button" onClick={() => handleDeletePartner(p.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            </div>
          )}

          {activePage === "Import / Export" && (
            <div className="two-col-grid">
              <SectionCard title="Trade Documentation" subtitle="Document readiness and compliance checkpoints.">
                <DetailRow label="Trade Type" value={tradeDetails.tradeType} />
                <DetailRow label="Invoice" value={tradeDetails.invoice} />
                <DetailRow label="Packing List" value={tradeDetails.packingList} />
                <DetailRow label="Customs Broker" value={tradeDetails.customsBroker} />
                <DetailRow label="Compliance" value={tradeDetails.compliance} />
                <DetailRow label="Export Mode" value={tradeDetails.exportMode} />
                <DetailRow label="Insurance" value={tradeDetails.insurance} />
                <DetailRow label="HS Code" value={tradeDetails.hsCode} />
              </SectionCard>
              <SectionCard title="Trade Readiness Summary" subtitle="Operational readiness for domestic and export movement.">
                <div className="summary-grid">
                  <SummaryTag label="Invoice Ready" colorClass="summary-green" />
                  <SummaryTag label="Packing Verified" colorClass="summary-blue" />
                  <SummaryTag label="Broker Assigned" colorClass="summary-purple" />
                  <SummaryTag label="Compliance Complete" colorClass="summary-amber" />
                  <SummaryTag label="Export Enabled" colorClass="summary-rose" />
                </div>
              </SectionCard>
            </div>
          )}

          {activePage === "Analytics" && (
            <>
              <div className="metrics-grid">
                {stats.map((s) => <MetricCard key={s.title} title={s.title} value={s.value} accent={s.accent} />)}
              </div>
              <div className="three-col-grid section-gap">
                <SectionCard title="Status Distribution" subtitle="Current shipment state across the platform.">
                  {analyticsLoading ? <div className="empty-state-text">Loading analytics...</div> : (
                    <div className="chart-list">
                      {analyticsData.statusDistribution.map((item) => (
                        <ChartRow key={item.label} label={item.label} value={item.value} />
                      ))}
                    </div>
                  )}
                </SectionCard>
                <SectionCard title="Priority Distribution" subtitle="Current shipment priority mix.">
                  {analyticsLoading ? <div className="empty-state-text">Loading analytics...</div> : (
                    <div className="chart-list">
                      {analyticsData.priorityDistribution.map((item) => (
                        <ChartRow key={item.label} label={item.label} value={item.value} />
                      ))}
                    </div>
                  )}
                </SectionCard>
                <SectionCard title="Partner Status" subtitle="Operational status of logistics partners.">
                  {analyticsLoading ? <div className="empty-state-text">Loading analytics...</div> : (
                    <div className="chart-list">
                      {analyticsData.partnerStatus.map((item) => (
                        <ChartRow key={item.label} label={item.label} value={item.value} />
                      ))}
                    </div>
                  )}
                </SectionCard>
              </div>
              <div className="two-col-grid section-gap">
                <SectionCard title="Analytics Summary" subtitle="Dashboard-driven analytics blocks connected to backend counts.">
                  <div className="analytics-grid">
                    <AnalyticsBox title="Active Partners" value={dashboardSummary?.totalPartners ?? partners.length} />
                    <AnalyticsBox title="Suspicious Events" value={dashboardSummary?.suspiciousActivities ?? 0} />
                    <AnalyticsBox title="Blocked Files" value={dashboardSummary?.blockedFiles ?? 0} />
                    <AnalyticsBox title="Delivered" value={dashboardSummary?.delivered ?? 0} />
                  </div>
                </SectionCard>
                <SectionCard title="AI / Business Insights" subtitle="Simple intelligence generated from analytics APIs.">
                  {analyticsLoading ? <div className="empty-state-text">Loading insights...</div> : (
                    <ul className="ai-list">
                      {analyticsData.insights.map((insight,i) => <li key={i}>{insight}</li>)}
                    </ul>
                  )}
                </SectionCard>
              </div>
            </>
          )}

          {activePage === "Security Center" && allowedMenuItems.includes("Security Center") && (
            <>
              <div className="metrics-grid">
                {securityStats.map((s) => <MetricCard key={s.title} title={s.title} value={s.value} accent={s.accent} />)}
              </div>
              <div className="two-col-grid section-gap">
                <SectionCard title="Suspicious Activity Monitor"
                  subtitle="Behavior-based activity checks across users, carriers, and operations.">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>User / Source</th><th>Activity</th><th>Severity</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {suspiciousActivities.length === 0 ? (
                          <tr><td colSpan="4" style={{textAlign:"center",color:"#94a3b8"}}>No suspicious activities found.</td></tr>
                        ) : suspiciousActivities.map((item,i) => (
                          <tr key={item.id||i}>
                            <td>{item.user}</td><td>{item.activity}</td>
                            <td><span className={`badge ${item.severity==="High"?"badge-danger":item.severity==="Medium"?"badge-warning":"badge-success"}`}>{item.severity}</span></td>
                            <td><span className="badge badge-blue">{item.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>
                <SectionCard title="Blocked Files / Malware Shield"
                  subtitle="File screening for dangerous uploads, suspicious scripts, and harmful attachments.">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>File</th><th>Uploader</th><th>Malware Risk</th><th>Action</th></tr>
                      </thead>
                      <tbody>
                        {blockedFiles.length === 0 ? (
                          <tr><td colSpan="4" style={{textAlign:"center",color:"#94a3b8"}}>No blocked files found.</td></tr>
                        ) : blockedFiles.map((file,i) => (
                          <tr key={file.id||i}>
                            <td>{file.file}</td><td>{file.uploader}</td>
                            <td><span className={`badge ${file.malwareRisk==="Critical"?"badge-danger":"badge-warning"}`}>{file.malwareRisk}</span></td>
                            <td><span className="badge badge-blue">{file.action}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>
              </div>
              <div className="section-gap">
                <SectionCard title="Security Alerts"
                  subtitle="Fraud, malware, and suspicious activity alerts across the platform.">
                  <div className="alerts-grid">
                    {securityAlerts.map((alert,i) => (
                      <div key={i} className={`alert-card severity-${alert.severity.toLowerCase()}`}>
                        <div className="alert-title">{alert.title}</div>
                        <div className="alert-meta">
                          <span className={`badge ${alert.severity==="Critical"?"badge-danger":alert.severity==="High"?"badge-warning":"badge-success"}`}>{alert.severity}</span>
                          <span className="alert-meta-text">{alert.source}</span>
                          <span className="alert-meta-text">{alert.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </div>
              <div className="section-gap">
                <SectionCard title="Audit Logs"
                  subtitle="Track all system activities including login, shipments, and partner changes.">
                  {auditLoading ? <div className="empty-state-text">Loading audit logs...</div> : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr><th>Action</th><th>Entity</th><th>ID</th><th>Method</th><th>Path</th><th>IP</th><th>Time</th></tr>
                        </thead>
                        <tbody>
                          {auditLogs.length === 0 ? (
                            <tr><td colSpan="7" style={{textAlign:"center",color:"#94a3b8"}}>No audit logs found.</td></tr>
                          ) : auditLogs.map((log) => (
                            <tr key={log.id}>
                              <td><span className="badge badge-blue">{log.action}</span></td>
                              <td>{log.entityType}</td><td>{log.entityId||"-"}</td>
                              <td>{log.method}</td><td>{log.path}</td><td>{log.ipAddress}</td>
                              <td>{new Date(log.createdAt).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SectionCard>
              </div>
            </>
          )}

          {activePage === "Alerts" && (
            <SectionCard title="AI Alert Center" subtitle="Real-time system generated alerts">
              <div className="alerts-grid">
                {alertsData.length === 0 ? (
                  <div className="empty-state-text">No alerts. System running smoothly.</div>
                ) : alertsData.map((alert, i) => {
                  const sev = (alert.severity || alert.type || "info").toLowerCase();
                  return (
                    <div key={i} className={`alert-card severity-${sev}`}>
                      <div className="alert-title">{alert.type}</div>
                      <div style={{fontSize:14,color:"#cbd5e1",marginBottom:8}}>{alert.message}</div>
                      {alert.severity && (
                        <div className="alert-meta">
                          <span className={`badge ${sev==="critical"||sev==="high"?"badge-danger":sev==="medium"?"badge-warning":"badge-blue"}`}>
                            {alert.severity}
                          </span>
                          {alert.time && <span className="alert-meta-text">{alert.time}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {activePage === "Settings" && (
            <div className="two-col-grid">
              <SectionCard title="Platform Settings" subtitle="Core system configuration and integrations.">
                <DetailRow label="Theme" value="Dark Mode" />
                <DetailRow label="Notifications" value="Enabled" />
                <DetailRow label="Tracking Refresh" value="30 seconds" />
                <DetailRow label="Weather Source" value="Open-Meteo" />
                <DetailRow label="Route Engine" value="OpenRouteService" />
              </SectionCard>
              <SectionCard title="System Preferences" subtitle="Control operational defaults for monitoring and decisions.">
                <DetailRow label="Auto Rerouting" value="Enabled" />
                <DetailRow label="High Risk Threshold" value="3+" />
                <DetailRow label="Delay Alert Trigger" value="25%" />
                <DetailRow label="ETA Refresh Mode" value="Dynamic" />
              </SectionCard>
            </div>
          )}
        </main>
      </div>

      {toast.show && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}

      {confirmModal.open && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Confirm Action</h3>
            <p>{confirmModal.message}</p>
            <div style={{display:"flex",gap:10,marginTop:16}}>
              <button className="danger-button" onClick={confirmModal.onConfirm}>Confirm</button>
              <button className="logout-button" onClick={closeConfirm}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  function MetricCard({ title, value, accent }) {
    return (
      <div className={`metric-card accent-${accent}`}>
        <div className="metric-label">{title}</div>
        <div className="metric-value">{value}</div>
      </div>
    );
  }
  function SectionCard({ title, subtitle, children }) {
    return (
      <div className="section-card">
        <div className="section-header">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </div>
    );
  }
  function DetailRow({ label, value }) {
    return (
      <div className="detail-row">
        <span className="detail-label">{label}</span>
        <strong className="detail-value">{value}</strong>
      </div>
    );
  }
  function SummaryTag({ label, colorClass }) {
    return <div className={`summary-tag ${colorClass}`}>{label}</div>;
  }
  function AnalyticsBox({ title, value }) {
    return (
      <div className="analytics-box">
        <div className="analytics-box-title">{title}</div>
        <div className="analytics-box-value">{value}</div>
      </div>
    );
  }
  function ChartRow({ label, value }) {
    const safeValue = Number(value) || 0;
    const barWidth = Math.min(100, safeValue * 12 + 10);
    return (
      <div className="chart-row">
        <div className="chart-row-header">
          <span>{label}</span><strong>{safeValue}</strong>
        </div>
        <div className="chart-bar-track">
          <div className="chart-bar-fill" style={{ width: `${barWidth}%` }} />
        </div>
      </div>
    );
  }
}

export default App;