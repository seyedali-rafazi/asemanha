"""
Builds worldwide airport and ground antenna/navaid datasets from OurAirports
public-domain CSV data for frontend static delivery (public/data), preserving
the existing Iran baseline entries.

Outputs:
  - public/data/world_airports.json
  - public/data/world_antennas.json
"""

from __future__ import annotations

import csv
import io
import json
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List

import httpx

ROOT = Path(__file__).resolve().parent.parent
FRONTEND_AIRPORT_BASELINE = (
    ROOT / "src" / "pages" / "Home" / "components" / "AirportLayer" / "data" / "iran_airports.json"
)
FRONTEND_ANTENNA_BASELINE = (
    ROOT / "src" / "pages" / "Home" / "components" / "AntennaLayer" / "data" / "iran_antennas.json"
)
PUBLIC_DATA = ROOT / "public" / "data"

BASE_URL = "https://davidmegginson.github.io/ourairports-data"

# Major worldwide Primary ATC Radar & ADS-B Hub Stations (complementing OurAirports navaids)
GLOBAL_RADAR_HUBS: List[Dict[str, Any]] = [
    # Middle East
    {"id": "RD-DXB", "name": "Dubai Approach Primary Radar", "type": "Radar", "lat": 25.2528, "lon": 55.3644, "frequency": "124.9 MHz", "range_km": 280, "operator": "UAE GCAA", "country": "United Arab Emirates", "status": "active", "power": "HIGH"},
    {"id": "RD-DOH", "name": "Doha Long-Range ADS-B", "type": "ADS-B", "lat": 25.2731, "lon": 51.6081, "frequency": "1090 MHz", "range_km": 380, "operator": "Qatar CAA", "country": "Qatar", "status": "active", "power": "HIGH"},
    {"id": "RD-RUH", "name": "Riyadh En-Route Radar", "type": "Radar", "lat": 24.9576, "lon": 46.6988, "frequency": "126.1 MHz", "range_km": 300, "operator": "Saudi SANS", "country": "Saudi Arabia", "status": "active", "power": "HIGH"},
    {"id": "RD-JED", "name": "Jeddah Red Sea ADS-B", "type": "ADS-B", "lat": 21.6796, "lon": 39.1565, "frequency": "1090 MHz", "range_km": 360, "operator": "Saudi SANS", "country": "Saudi Arabia", "status": "active", "power": "HIGH"},
    {"id": "RD-IST", "name": "Istanbul FIR Primary Radar", "type": "Radar", "lat": 41.2753, "lon": 28.7519, "frequency": "125.4 MHz", "range_km": 300, "operator": "Turkey DHMI", "country": "Turkey", "status": "active", "power": "HIGH"},
    {"id": "RD-ANK", "name": "Ankara Central ADS-B", "type": "ADS-B", "lat": 40.1281, "lon": 32.9951, "frequency": "1090 MHz", "range_km": 370, "operator": "Turkey DHMI", "country": "Turkey", "status": "active", "power": "HIGH"},
    {"id": "RD-BGW", "name": "Baghdad FIR En-Route Radar", "type": "Radar", "lat": 33.2625, "lon": 44.2346, "frequency": "123.7 MHz", "range_km": 260, "operator": "Iraq ICAA", "country": "Iraq", "status": "active", "power": "HIGH"},
    {"id": "RD-KWI", "name": "Kuwait Gulf Coastal Radar", "type": "Radar", "lat": 29.2266, "lon": 47.9689, "frequency": "125.1 MHz", "range_km": 250, "operator": "Kuwait DGCA", "country": "Kuwait", "status": "active", "power": "HIGH"},
    {"id": "RD-MCT", "name": "Muscat Arabian Sea ADS-B", "type": "ADS-B", "lat": 23.5933, "lon": 58.2844, "frequency": "1090 MHz", "range_km": 390, "operator": "Oman CAA", "country": "Oman", "status": "active", "power": "HIGH"},
    {"id": "RD-CAI", "name": "Cairo ACC Primary Radar", "type": "Radar", "lat": 30.1219, "lon": 31.4056, "frequency": "126.9 MHz", "range_km": 290, "operator": "Egypt NANSC", "country": "Egypt", "status": "active", "power": "HIGH"},
    # Europe
    {"id": "RD-LHR", "name": "London Swanwick Primary Radar", "type": "Radar", "lat": 51.4700, "lon": -0.4543, "frequency": "134.9 MHz", "range_km": 300, "operator": "UK NATS", "country": "United Kingdom", "status": "active", "power": "HIGH"},
    {"id": "RD-FRA", "name": "Frankfurt Langen ACC Radar", "type": "Radar", "lat": 50.0379, "lon": 8.5622, "frequency": "120.8 MHz", "range_km": 310, "operator": "Germany DFS", "country": "Germany", "status": "active", "power": "HIGH"},
    {"id": "RD-CDG", "name": "Paris North ADS-B Receiver", "type": "ADS-B", "lat": 49.0097, "lon": 2.5479, "frequency": "1090 MHz", "range_km": 380, "operator": "France DSNA", "country": "France", "status": "active", "power": "HIGH"},
    {"id": "RD-AMS", "name": "Amsterdam Schiphol Radar", "type": "Radar", "lat": 52.3105, "lon": 4.7683, "frequency": "121.2 MHz", "range_km": 260, "operator": "Netherlands LVNL", "country": "Netherlands", "status": "active", "power": "HIGH"},
    {"id": "RD-MAD", "name": "Madrid Torrejón En-Route Radar", "type": "Radar", "lat": 40.4983, "lon": -3.5676, "frequency": "127.5 MHz", "range_km": 290, "operator": "Spain ENAIRE", "country": "Spain", "status": "active", "power": "HIGH"},
    {"id": "RD-FCO", "name": "Rome Ciampino ACC Radar", "type": "Radar", "lat": 41.8003, "lon": 12.2389, "frequency": "124.2 MHz", "range_km": 280, "operator": "Italy ENAV", "country": "Italy", "status": "active", "power": "HIGH"},
    {"id": "RD-ATH", "name": "Athens Aegean ADS-B", "type": "ADS-B", "lat": 37.9364, "lon": 23.9445, "frequency": "1090 MHz", "range_km": 360, "operator": "Greece HCAA", "country": "Greece", "status": "active", "power": "HIGH"},
    {"id": "RD-SVO", "name": "Moscow FIR Surveillance Radar", "type": "Radar", "lat": 55.9726, "lon": 37.4146, "frequency": "127.7 MHz", "range_km": 320, "operator": "Russia ATM", "country": "Russia", "status": "active", "power": "HIGH"},
    {"id": "RD-ARN", "name": "Stockholm Nordic ADS-B", "type": "ADS-B", "lat": 59.6519, "lon": 17.9186, "frequency": "1090 MHz", "range_km": 350, "operator": "Sweden LFV", "country": "Sweden", "status": "active", "power": "HIGH"},
    {"id": "RD-WAW", "name": "Warsaw FIR Primary Radar", "type": "Radar", "lat": 52.1657, "lon": 20.9671, "frequency": "125.0 MHz", "range_km": 270, "operator": "Poland PANSA", "country": "Poland", "status": "active", "power": "HIGH"},
    # Asia & Oceania
    {"id": "RD-DEL", "name": "Delhi ACC Primary Radar", "type": "Radar", "lat": 28.5562, "lon": 77.1000, "frequency": "126.3 MHz", "range_km": 300, "operator": "India AAI", "country": "India", "status": "active", "power": "HIGH"},
    {"id": "RD-BOM", "name": "Mumbai Oceanic ADS-B", "type": "ADS-B", "lat": 19.0896, "lon": 72.8656, "frequency": "1090 MHz", "range_km": 400, "operator": "India AAI", "country": "India", "status": "active", "power": "HIGH"},
    {"id": "RD-KHI", "name": "Karachi FIR Coastal Radar", "type": "Radar", "lat": 24.9065, "lon": 67.1608, "frequency": "125.5 MHz", "range_km": 280, "operator": "Pakistan CAA", "country": "Pakistan", "status": "active", "power": "HIGH"},
    {"id": "RD-PEK", "name": "Beijing Capital ACC Radar", "type": "Radar", "lat": 40.0799, "lon": 116.6031, "frequency": "125.9 MHz", "range_km": 320, "operator": "China CAAC", "country": "China", "status": "active", "power": "HIGH"},
    {"id": "RD-PVG", "name": "Shanghai East Sea ADS-B", "type": "ADS-B", "lat": 31.1443, "lon": 121.8083, "frequency": "1090 MHz", "range_km": 380, "operator": "China CAAC", "country": "China", "status": "active", "power": "HIGH"},
    {"id": "RD-HND", "name": "Tokyo Bay Primary Radar", "type": "Radar", "lat": 35.5494, "lon": 139.7798, "frequency": "124.1 MHz", "range_km": 310, "operator": "Japan JCAB", "country": "Japan", "status": "active", "power": "HIGH"},
    {"id": "RD-ICN", "name": "Seoul Incheon ADS-B Station", "type": "ADS-B", "lat": 37.4602, "lon": 126.4407, "frequency": "1090 MHz", "range_km": 360, "operator": "South Korea MOLIT", "country": "South Korea", "status": "active", "power": "HIGH"},
    {"id": "RD-SIN", "name": "Singapore Changi Long-Range Radar", "type": "Radar", "lat": 1.3644, "lon": 103.9915, "frequency": "123.7 MHz", "range_km": 350, "operator": "Singapore CAAS", "country": "Singapore", "status": "active", "power": "HIGH"},
    {"id": "RD-BKK", "name": "Bangkok ACC Surveillance Radar", "type": "Radar", "lat": 13.6900, "lon": 100.7501, "frequency": "124.3 MHz", "range_km": 290, "operator": "AEROTHAI", "country": "Thailand", "status": "active", "power": "HIGH"},
    {"id": "RD-SYD", "name": "Sydney Tasman ADS-B", "type": "ADS-B", "lat": -33.9399, "lon": 151.1753, "frequency": "1090 MHz", "range_km": 410, "operator": "Airservices Australia", "country": "Australia", "status": "active", "power": "HIGH"},
    {"id": "RD-AKL", "name": "Auckland Pacific ADS-B", "type": "ADS-B", "lat": -37.0082, "lon": 174.7850, "frequency": "1090 MHz", "range_km": 400, "operator": "Airways NZ", "country": "New Zealand", "status": "active", "power": "HIGH"},
    # Americas
    {"id": "RD-JFK", "name": "New York TRACON Primary Radar", "type": "Radar", "lat": 40.6413, "lon": -73.7781, "frequency": "125.7 MHz", "range_km": 310, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-ORD", "name": "Chicago Center En-Route Radar", "type": "Radar", "lat": 41.9742, "lon": -87.9073, "frequency": "126.9 MHz", "range_km": 320, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-ATL", "name": "Atlanta ARTCC ADS-B", "type": "ADS-B", "lat": 33.6407, "lon": -84.4277, "frequency": "1090 MHz", "range_km": 390, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-DFW", "name": "Dallas Fort Worth Radar", "type": "Radar", "lat": 32.8998, "lon": -97.0403, "frequency": "124.3 MHz", "range_km": 300, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-LAX", "name": "Los Angeles Pacific Radar", "type": "Radar", "lat": 33.9416, "lon": -118.4085, "frequency": "124.9 MHz", "range_km": 330, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-MIA", "name": "Miami Caribbean ADS-B", "type": "ADS-B", "lat": 25.7959, "lon": -80.2870, "frequency": "1090 MHz", "range_km": 400, "operator": "US FAA", "country": "United States", "status": "active", "power": "HIGH"},
    {"id": "RD-YYZ", "name": "Toronto ACC Primary Radar", "type": "Radar", "lat": 43.6777, "lon": -79.6248, "frequency": "128.8 MHz", "range_km": 300, "operator": "NAV CANADA", "country": "Canada", "status": "active", "power": "HIGH"},
    {"id": "RD-YVR", "name": "Vancouver Coastal ADS-B", "type": "ADS-B", "lat": 49.1967, "lon": -123.1815, "frequency": "1090 MHz", "range_km": 370, "operator": "NAV CANADA", "country": "Canada", "status": "active", "power": "HIGH"},
    {"id": "RD-MEX", "name": "Mexico City ACC Radar", "type": "Radar", "lat": 19.4361, "lon": -99.0719, "frequency": "123.9 MHz", "range_km": 280, "operator": "Mexico SENEAM", "country": "Mexico", "status": "active", "power": "HIGH"},
    {"id": "RD-GRU", "name": "Sao Paulo ACC Surveillance Radar", "type": "Radar", "lat": -23.4356, "lon": -46.4731, "frequency": "125.6 MHz", "range_km": 310, "operator": "Brazil DECEA", "country": "Brazil", "status": "active", "power": "HIGH"},
    {"id": "RD-EZE", "name": "Buenos Aires Ezeiza ADS-B", "type": "ADS-B", "lat": -34.8222, "lon": -58.5358, "frequency": "1090 MHz", "range_km": 360, "operator": "Argentina EANA", "country": "Argentina", "status": "active", "power": "HIGH"},
    {"id": "RD-BOG", "name": "Bogota Andes Primary Radar", "type": "Radar", "lat": 4.7016, "lon": -74.1469, "frequency": "124.5 MHz", "range_km": 270, "operator": "Colombia Aerocivil", "country": "Colombia", "status": "active", "power": "HIGH"},
    # Africa
    {"id": "RD-JNB", "name": "Johannesburg ACC Primary Radar", "type": "Radar", "lat": -26.1392, "lon": 28.2460, "frequency": "126.7 MHz", "range_km": 300, "operator": "South Africa ATNS", "country": "South Africa", "status": "active", "power": "HIGH"},
    {"id": "RD-ADD", "name": "Addis Ababa Horn ADS-B", "type": "ADS-B", "lat": 8.9779, "lon": 38.7993, "frequency": "1090 MHz", "range_km": 360, "operator": "Ethiopia ECAA", "country": "Ethiopia", "status": "active", "power": "HIGH"},
    {"id": "RD-NBO", "name": "Nairobi East Africa Radar", "type": "Radar", "lat": -1.3192, "lon": 36.9278, "frequency": "124.3 MHz", "range_km": 260, "operator": "Kenya KCAA", "country": "Kenya", "status": "active", "power": "HIGH"},
    {"id": "RD-CMN", "name": "Casablanca Atlantic ADS-B", "type": "ADS-B", "lat": 33.3675, "lon": -7.5898, "frequency": "1090 MHz", "range_km": 370, "operator": "Morocco ONDA", "country": "Morocco", "status": "active", "power": "HIGH"},
    {"id": "RD-LOS", "name": "Lagos Gulf Primary Radar", "type": "Radar", "lat": 6.5774, "lon": 3.3212, "frequency": "124.7 MHz", "range_km": 260, "operator": "Nigeria NAMA", "country": "Nigeria", "status": "active", "power": "HIGH"},
]


def _safe_float(val: str) -> float | None:
    try:
        v = float(val)
        return v
    except (TypeError, ValueError):
        return None


def _safe_int(val: str, default: int = 0) -> int:
    try:
        return int(round(float(val)))
    except (TypeError, ValueError):
        return default


def _format_navaid_frequency(nav_type: str, freq_khz_raw: str) -> str:
    val = _safe_float(freq_khz_raw)
    if val is None or val <= 0:
        return "1090 MHz"
    t = nav_type.upper()
    if "NDB" in t and val < 2000:
        return f"{int(round(val))} kHz"
    if val >= 10000:
        return f"{val / 1000:.2f} MHz"
    return f"{val:.1f} kHz"


def _estimate_range_km(nav_type: str, power: str) -> int:
    t = nav_type.upper()
    p = power.upper()
    if t in ("VOR-DME", "VORTAC", "VOR", "TACAN"):
        if p == "HIGH":
            return 240
        if p == "MEDIUM":
            return 150
        return 85
    if t == "DME":
        if p == "HIGH":
            return 190
        if p == "MEDIUM":
            return 125
        return 75
    # NDB / NDB-DME
    if p == "HIGH":
        return 150
    if p == "MEDIUM":
        return 95
    return 55


def main() -> None:
    client = httpx.Client(trust_env=False, follow_redirects=True, timeout=60)

    print("Downloading OurAirports CSV datasets...")
    countries_csv = client.get(f"{BASE_URL}/countries.csv").text
    runways_csv = client.get(f"{BASE_URL}/runways.csv").text
    airports_csv = client.get(f"{BASE_URL}/airports.csv").text
    navaids_csv = client.get(f"{BASE_URL}/navaids.csv").text

    # 1. Country code -> name map
    country_map: Dict[str, str] = {}
    for row in csv.DictReader(io.StringIO(countries_csv)):
        code = (row.get("code") or "").strip().upper()
        name = (row.get("name") or "").strip()
        if code and name:
            country_map[code] = name

    # 2. Runway count per airport_ident
    runway_counts: Counter[str] = Counter()
    for row in csv.DictReader(io.StringIO(runways_csv)):
        if (row.get("closed") or "").strip() == "1":
            continue
        ident = (row.get("airport_ident") or "").strip().upper()
        if ident:
            runway_counts[ident] += 1

    # 3. Load baseline Iran airports to preserve exact IDs & curated metadata
    baseline_airports: List[Dict[str, Any]] = json.loads(
        FRONTEND_AIRPORT_BASELINE.read_text(encoding="utf-8")
    )
    seen_icaos = set()
    seen_iatas = set()
    airports_out: List[Dict[str, Any]] = []

    for ap in baseline_airports:
        ap_copy = dict(ap)
        ap_copy["size"] = "large" if ap_copy.get("iata") in {"IKA", "THR", "MHD", "SYZ", "IFN", "TBZ"} else "medium"
        airports_out.append(ap_copy)
        if ap_copy.get("icao"):
            seen_icaos.add(ap_copy["icao"].upper())
        if ap_copy.get("iata"):
            seen_iatas.add(ap_copy["iata"].upper())

    # 4. Add all worldwide airports: large, medium, plus any non-closed airport with IATA or scheduled service
    for row in csv.DictReader(io.StringIO(airports_csv)):
        ap_type = (row.get("type") or "").strip()
        if ap_type in ("closed", "heliport", "balloonport"):
            continue

        iata = (row.get("iata_code") or "").strip().upper()
        scheduled = (row.get("scheduled_service") or "").strip().lower() == "yes"

        if ap_type not in ("large_airport", "medium_airport") and not iata and not scheduled:
            continue

        lat = _safe_float(row.get("latitude_deg") or "")
        lon = _safe_float(row.get("longitude_deg") or "")
        if lat is None or lon is None:
            continue

        ident = (row.get("ident") or "").strip().upper()
        icao = (row.get("icao_code") or row.get("gps_code") or ident).strip().upper()
        if not icao:
            continue

        if icao in seen_icaos or (iata and iata in seen_iatas):
            continue

        seen_icaos.add(icao)
        if iata:
            seen_iatas.add(iata)

        iso_country = (row.get("iso_country") or "").strip().upper()
        country = country_map.get(iso_country, iso_country or "Unknown")
        city = (row.get("municipality") or "").strip() or country
        name = (row.get("name") or icao).strip()
        elevation_ft = _safe_int(row.get("elevation_ft") or "", 0)
        runways = max(1, runway_counts.get(ident, 0) or runway_counts.get(icao, 0) or 1)
        size = (
            "large"
            if ap_type == "large_airport"
            else "medium"
            if ap_type == "medium_airport"
            else "small"
        )

        airports_out.append(
            {
                "id": f"AP-{icao}",
                "name": name,
                "iata": iata,
                "icao": icao,
                "lat": round(lat, 4),
                "lon": round(lon, 4),
                "city": city,
                "country": country,
                "elevation_ft": elevation_ft,
                "runways": runways,
                "size": size,
            }
        )

    # 5. Build worldwide antennas: baseline Iran antennas + global Radar/ADS-B hubs + all OurAirports navaids
    baseline_antennas: List[Dict[str, Any]] = json.loads(
        FRONTEND_ANTENNA_BASELINE.read_text(encoding="utf-8")
    )
    antennas_out: List[Dict[str, Any]] = []
    seen_antenna_ids = set()

    for ant in baseline_antennas:
        ant_copy = dict(ant)
        ant_copy.setdefault("country", "Iran")
        ant_copy.setdefault("power", "HIGH")
        antennas_out.append(ant_copy)
        seen_antenna_ids.add(ant_copy["id"])

    for hub in GLOBAL_RADAR_HUBS:
        if hub["id"] not in seen_antenna_ids:
            antennas_out.append(hub)
            seen_antenna_ids.add(hub["id"])

    for row in csv.DictReader(io.StringIO(navaids_csv)):
        lat = _safe_float(row.get("latitude_deg") or "")
        lon = _safe_float(row.get("longitude_deg") or "")
        if lat is None or lon is None:
            continue
        # Basic sanity bounds
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            continue

        raw_id = (row.get("id") or "").strip()
        ident = (row.get("ident") or "").strip().upper()
        nav_type = (row.get("type") or "VOR").strip().upper()
        raw_name = (row.get("name") or ident or "Ground Station").strip()
        iso_country = (row.get("iso_country") or "").strip().upper()
        country = country_map.get(iso_country, iso_country or "International")
        power_raw = (row.get("power") or "MEDIUM").strip().upper()
        power = power_raw if power_raw in ("HIGH", "MEDIUM", "LOW") else "MEDIUM"

        ant_id = f"NA-{raw_id or ident}"
        if ant_id in seen_antenna_ids:
            continue
        seen_antenna_ids.add(ant_id)

        label_name = f"{raw_name} ({ident})" if ident and ident not in raw_name.upper() else raw_name

        antennas_out.append(
            {
                "id": ant_id,
                "name": label_name,
                "type": nav_type,
                "lat": round(lat, 4),
                "lon": round(lon, 4),
                "frequency": _format_navaid_frequency(nav_type, row.get("frequency_khz") or ""),
                "range_km": _estimate_range_km(nav_type, power),
                "operator": f"{country} ATC",
                "country": country,
                "status": "active",
                "power": power,
            }
        )

    # Save compact JSON to frontend public/data only (served statically via CDN)
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)

    airports_json = json.dumps(airports_out, ensure_ascii=False, separators=(",", ":"))
    antennas_json = json.dumps(antennas_out, ensure_ascii=False, separators=(",", ":"))

    (PUBLIC_DATA / "world_airports.json").write_text(airports_json, encoding="utf-8")
    (PUBLIC_DATA / "world_antennas.json").write_text(antennas_json, encoding="utf-8")

    print(f"Generated {len(airports_out):,} worldwide airports ({len(airports_json) / 1024 / 1024:.2f} MB)")
    print(f"Generated {len(antennas_out):,} worldwide antennas ({len(antennas_json) / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()
