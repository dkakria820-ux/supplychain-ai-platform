window.onload = () => {
  const { Engine, World, Bodies, Body, Runner } = Matter;

  const engine = Engine.create();
  const world = engine.world;
  engine.world.gravity.y = -0.15;

  const runner = Runner.create();
  Runner.run(runner, engine);

  const statusText = document.getElementById("statusText");
  const routeLabel = document.getElementById("routeLabel");
  const etaLabel = document.getElementById("etaLabel");
  const alertsBox = document.getElementById("alerts");
  const terminal = document.getElementById("terminal");
  const floatingStatus = document.getElementById("floatingStatus");
  const riskScoreEl = document.getElementById("riskScore");
  const delayProbabilityEl = document.getElementById("delayProbability");
  const etaChangeEl = document.getElementById("etaChange");
  const routeComparisonEl = document.getElementById("routeComparison");

  const routeApiKey = "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjE2OGFmY2ZkYThhZDRmZDY5YTNiZGQ3YzQ5YjMzNWYwIiwiaCI6Im11cm11cjY0In0=";

  const start = { name: "Delhi", lng: 77.2090, lat: 28.6139 };
  const end = { name: "Amritsar", lng: 74.8723, lat: 31.6340 };
  const rerouteEnd = { name: "Ludhiana", lng: 75.8577, lat: 30.9000 };
  const altRoute = { name: "Jalandhar", lng: 75.5762, lat: 31.3260 };

  routeLabel.textContent = `Route: ${start.name} → ${end.name}`;

  const map = L.map("map", {
    zoomControl: true
  }).setView([28.6, 77.2], 6);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap",
    maxZoom: 18
  }).addTo(map);

  const shipmentPin = L.marker([start.lat, start.lng]).addTo(map);
  shipmentPin.bindPopup("Shipment Origin: Delhi");

  let routeLine = null;
  let truck = null;
  let truckMoveTimer = null;
  let rerouted = false;
  let lastEtaMinutes = 0;

  const chartLabels = [];
  const chartRiskData = [];
  const chartTempData = [];

  const chartCtx = document.getElementById("riskChart").getContext("2d");
  const riskChart = new Chart(chartCtx, {
    type: "line",
    data: {
      labels: chartLabels,
      datasets: [
        {
          label: "Risk Score",
          data: chartRiskData,
          borderColor: "#00f5d4",
          backgroundColor: "rgba(0,245,212,0.15)",
          tension: 0.35,
          fill: true
        },
        {
          label: "Temp °C",
          data: chartTempData,
          borderColor: "#ffd166",
          backgroundColor: "rgba(255,209,102,0.08)",
          tension: 0.35,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#e8f7ff"
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#9dd8d0" },
          grid: { color: "rgba(255,255,255,0.06)" }
        },
        y: {
          ticks: { color: "#9dd8d0" },
          grid: { color: "rgba(255,255,255,0.06)" }
        }
      }
    }
  });

  function log(message) {
    const p = document.createElement("p");
    p.className = "log-line";
    p.textContent = `> ${message}`;
    terminal.appendChild(p);
    terminal.scrollTop = terminal.scrollHeight;
  }

  function setStatus(message) {
    statusText.textContent = message;
    floatingStatus.textContent = message;
  }

  function addAlert(text) {
    const item = document.createElement("div");
    item.className = "alert-item";
    item.textContent = text;
    alertsBox.prepend(item);
  }

  function createFloatingAlert(text) {
    const box = Bodies.rectangle(
      Math.random() * (window.innerWidth - 240) + 120,
      window.innerHeight - 20,
      220,
      70,
      {
        restitution: 0.9,
        frictionAir: 0.02
      }
    );

    World.add(world, box);

    const div = document.createElement("div");
    div.className = "alert-box";
    div.textContent = text;
    document.body.appendChild(div);

    let ticks = 0;

    (function update() {
      ticks += 1;
      div.style.left = `${box.position.x - 110}px`;
      div.style.top = `${box.position.y - 35}px`;

      if (ticks % 8 === 0) {
        Body.setVelocity(box, {
          x: (Math.random() - 0.5) * 1.2,
          y: box.velocity.y
        });
      }

      if (box.position.y < -100 || ticks > 900) {
        World.remove(world, box);
        div.remove();
        return;
      }

      requestAnimationFrame(update);
    })();
  }

  function createTruckIcon() {
    return L.divIcon({
      html: `<div class="truck-marker">🚚</div>`,
      className: "",
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
  }

  function clearTruckTimer() {
    if (truckMoveTimer) {
      clearTimeout(truckMoveTimer);
      truckMoveTimer = null;
    }
  }

  function animateTruck(points) {
    clearTruckTimer();

    if (!points || points.length === 0) {
      log("truck animation skipped");
      return;
    }

    if (truck) {
      map.removeLayer(truck);
      truck = null;
    }

    truck = L.marker(points[0], {
      icon: createTruckIcon(),
      zIndexOffset: 2000
    }).addTo(map);

    let i = 0;

    function move() {
      if (!truck) return;

      if (i < points.length) {
        truck.setLatLng(points[i]);
        i += 1;
        truckMoveTimer = setTimeout(move, 80);
      } else {
        log("shipment delivered");
        setStatus("Shipment delivered");
      }
    }

    move();
  }

  function updateAnalyticsChart(risk, temp) {
    const now = new Date();
    const label = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

    chartLabels.push(label);
    chartRiskData.push(risk);
    chartTempData.push(temp);

    if (chartLabels.length > 8) {
      chartLabels.shift();
      chartRiskData.shift();
      chartTempData.shift();
    }

    riskChart.update();
  }

  function updatePredictionPanel(risk, delayProbability, etaChange) {
    riskScoreEl.textContent = risk;
    delayProbabilityEl.textContent = `${delayProbability}%`;
    etaChangeEl.textContent = `${etaChange} min`;
  }

  function updateComparisonPanel(primary, secondary) {
    routeComparisonEl.innerHTML = "";

    const primaryDiv = document.createElement("div");
    primaryDiv.className = "comparison-item best-route";
    primaryDiv.innerHTML = `
      <strong>Primary Route</strong><br>
      ETA: ${primary.eta} min<br>
      Risk: ${primary.risk}<br>
      Delay Probability: ${primary.delay}%
    `;

    const secondaryDiv = document.createElement("div");
    secondaryDiv.className = "comparison-item";
    secondaryDiv.innerHTML = `
      <strong>Alternate Route</strong><br>
      ETA: ${secondary.eta} min<br>
      Risk: ${secondary.risk}<br>
      Delay Probability: ${secondary.delay}%
    `;

    routeComparisonEl.appendChild(primaryDiv);
    routeComparisonEl.appendChild(secondaryDiv);
  }

  async function getRoute(from, to, labelText) {
    try {
      log(`requesting route: ${labelText}`);

      const url =
        `https://api.openrouteservice.org/v2/directions/driving-car` +
        `?api_key=${routeApiKey}` +
        `&start=${from.lng},${from.lat}` +
        `&end=${to.lng},${to.lat}`;

      const response = await fetch(url);
      const data = await response.json();

      if (!data.features || !data.features.length) {
        console.log("Route API response:", data);
        log("route API error");
        setStatus("Route unavailable");
        return null;
      }

      const coords = data.features[0].geometry.coordinates;
      const latlngs = coords.map(([lng, lat]) => [lat, lng]);

      const summary = data.features[0].properties.summary;
      const durationMinutes = Math.round(summary.duration / 60);

      if (routeLine) {
        map.removeLayer(routeLine);
      }

      routeLine = L.polyline(latlngs, {
        color: "#00eaff",
        weight: 5,
        opacity: 0.95
      }).addTo(map);

      map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });

      routeLabel.textContent = `Route: ${labelText}`;
      etaLabel.textContent = `ETA: ${durationMinutes} min`;
      lastEtaMinutes = durationMinutes;

      log("route updated");
      setStatus("Route active");

      animateTruck(latlngs);

      return {
        eta: durationMinutes,
        latlngs
      };
    } catch (error) {
      console.error(error);
      log("route fetch failed");
      setStatus("Route failed");
      return null;
    }
  }

  async function getRouteSummaryOnly(from, to) {
    try {
      const url =
        `https://api.openrouteservice.org/v2/directions/driving-car` +
        `?api_key=${routeApiKey}` +
        `&start=${from.lng},${from.lat}` +
        `&end=${to.lng},${to.lat}`;

      const response = await fetch(url);
      const data = await response.json();

      if (!data.features || !data.features.length) {
        return null;
      }

      const summary = data.features[0].properties.summary;
      return Math.round(summary.duration / 60);
    } catch {
      return null;
    }
  }

  function mapWeatherCodeToCondition(code) {
    if ([61, 63, 65, 80, 81, 82].includes(code)) return "Rain";
    if ([95, 96, 99].includes(code)) return "Thunderstorm";
    if ([45, 48].includes(code)) return "Fog";
    return "Clear";
  }

  function analyzeWeather(temp, condition) {
    let risk = 0;
    let message = "Safe route.";

    if (temp > 35) {
      risk += 2;
      message = "High temperature risk.";
    }

    if (condition.includes("Rain")) {
      risk += 3;
      message = "Rain delay expected.";
    }

    if (condition.includes("Fog")) {
      risk += 2;
      message = "Low visibility risk.";
    }

    const delayProbability = Math.min(risk * 25, 95);
    const etaChange = risk * 6;

    log(`AI risk score: ${risk}`);

    if (risk >= 3) {
      setStatus("High risk route");
    } else if (risk >= 1) {
      setStatus("Moderate risk route");
    } else {
      setStatus("Safe route");
    }

    addAlert(`AI: ${message}`);
    createFloatingAlert(`AI: ${message}`);

    updatePredictionPanel(risk, delayProbability, etaChange);
    updateAnalyticsChart(risk, temp);

    return { risk, delayProbability, etaChange };
  }

  async function updateRouteComparison(currentRisk, currentDelay) {
    const primaryEta = lastEtaMinutes || await getRouteSummaryOnly(start, end) || 0;
    const secondaryEta = await getRouteSummaryOnly(start, altRoute);

    const primary = {
      eta: primaryEta,
      risk: currentRisk,
      delay: currentDelay
    };

    const secondary = {
      eta: secondaryEta || primaryEta + 8,
      risk: Math.max(currentRisk - 1, 0),
      delay: Math.max(currentDelay - 10, 0)
    };

    updateComparisonPanel(primary, secondary);
  }

  async function checkWeather() {
    try {
      const url =
        "https://api.open-meteo.com/v1/forecast" +
        "?latitude=28.6139&longitude=77.2090" +
        "&current=temperature_2m,weather_code";

      const response = await fetch(url);
      const data = await response.json();

      if (!data.current) {
        console.log("Open-Meteo response:", data);
        log("weather unavailable");
        return;
      }

      const temp = data.current.temperature_2m;
      const weatherCode = data.current.weather_code;
      const condition = mapWeatherCodeToCondition(weatherCode);

      log(`weather: ${condition}, ${temp}°C`);

      const aiResult = analyzeWeather(temp, condition);
      await updateRouteComparison(aiResult.risk, aiResult.delayProbability);

      if ((condition === "Rain" || condition === "Thunderstorm") && !rerouted) {
        rerouted = true;
        addAlert("Weather disruption detected. Rerouting.");
        createFloatingAlert("⚠ Weather disruption. Rerouting.");
        log("recalculating route");
        await getRoute(start, rerouteEnd, `${start.name} → ${rerouteEnd.name}`);
      }
    } catch (error) {
      console.error(error);
      log("weather fetch failed");
    }
  }

  setStatus("Running...");
  log("system initialized");
  getRoute(start, end, `${start.name} → ${end.name}`);
  checkWeather();
  setInterval(checkWeather, 30000);
};