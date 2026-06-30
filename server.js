// Zero-dependency local server for the loan refinance dashboard.
// Serves index.html and proxies the ECB Data Portal API (which sends no CORS
// header, so the browser can't call it directly). Node 18+ has global fetch.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 4321;

// Euro-area countries that report the MIR consumer-credit series with current
// data. "U2" is the euro-area aggregate. (NL omitted: its series ended in 2002.)
const COUNTRIES = {
  U2: "Euro area", DE: "Germany", FR: "France", ES: "Spain", IT: "Italy",
  AT: "Austria", BE: "Belgium", PT: "Portugal", IE: "Ireland", FI: "Finland",
  GR: "Greece", LU: "Luxembourg", SK: "Slovakia", LT: "Lithuania",
  LV: "Latvia", EE: "Estonia", SI: "Slovenia", CY: "Cyprus", MT: "Malta",
};

// MIR series: consumer credit to households, new business, annualised agreed
// rate (AAR/NDER) — the headline benchmark for what banks charge households.
const seriesFor = (area) => `MIR/M.${area}.B.A2B.A.R.A.2250.EUR.N`;
const urlFor = (area) =>
  `https://data-api.ecb.europa.eu/service/data/${seriesFor(area)}?lastNObservations=24&format=csvdata`;

const cache = new Map(); // area -> { at, data }
const CACHE_MS = 6 * 60 * 60 * 1000; // 6h — data only changes monthly anyway

async function fetchRate(area) {
  const hit = cache.get(area);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const res = await fetch(urlFor(area), { headers: { Accept: "text/csv" } });
  if (!res.ok) throw new Error(`ECB API returned ${res.status}`);
  const csv = await res.text();

  const obs = csv
    .trim()
    .split("\n")
    .slice(1) // drop header row
    .map((line) => {
      // period is column 12, value column 13 (1-based). A quoted TITLE_COMPL
      // field appears later, so we only read the columns we need.
      const cols = line.split(",");
      return { period: cols[11], value: parseFloat(cols[12]) };
    })
    .filter((o) => o.period && !Number.isNaN(o.value))
    .sort((a, b) => a.period.localeCompare(b.period));

  const data = {
    area,
    country: COUNTRIES[area],
    series: seriesFor(area),
    observations: obs,
    latest: obs[obs.length - 1],
  };
  cache.set(area, { at: Date.now(), data });
  return data;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === "/api/countries") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(COUNTRIES));
    return;
  }

  if (url.pathname === "/api/rate") {
    const area = (url.searchParams.get("country") || "DE").toUpperCase();
    if (!COUNTRIES[area]) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: `Unsupported country '${area}'` }));
      return;
    }
    try {
      const data = await fetchRate(area);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: String(err.message || err) }));
    }
    return;
  }

  // Serve the dashboard for everything else.
  fs.readFile(path.join(__dirname, "index.html"), (err, buf) => {
    if (err) {
      res.writeHead(500);
      res.end("index.html not found");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(buf);
  });
});

server.listen(PORT, () => {
  console.log(`\n  Loan refinance dashboard →  http://localhost:${PORT}\n`);
});
