import {
  AirplanemodeActive,
  ArrowBack,
  Explore,
  Flight,
  FlightLand,
  FlightTakeoff,
  History,
  LocationOn,
  Radio,
  Refresh,
  Route,
  Schedule,
  Sensors,
  Speed,
  Terrain,
  VerticalAlignTop,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Fade,
  Grow,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useCallback, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import {
  formatDate,
  formatDateTime,
  formatDigits,
  formatNumber,
} from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import AircraftThumb from "../../flights/components/AircraftThumb";
import {
  useAircraftDetailQuery,
  useAircraftTrackQuery,
  useFlightsByAircraftQuery,
} from "../../telemetry/hooks/useAircraftQueries";
import type { AircraftDetail } from "../../telemetry/types/telemetry.types";

const pageMuted = "rgba(255,255,255,0.55)";
const pageText = "rgba(255,255,255,0.92)";

function InfoBlock({
  icon,
  label,
  value,
  delay,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  delay: number;
}) {
  return (
    <Grow in timeout={500 + delay}>
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: "#1d1f20",
          border: "1px solid rgba(255,255,255,0.08)",
          transition: "border-color 0.2s ease",
          "&:hover": { borderColor: "rgba(25,118,210,0.4)" },
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1} mb={0.75}>
          {icon}
          <Typography variant="caption" sx={{ color: pageMuted }}>
            {label}
          </Typography>
        </Stack>
        <Typography variant="h6" fontWeight={700} sx={{ color: pageText }}>
          {value}
        </Typography>
      </Box>
    </Grow>
  );
}

export default function AircraftDetailPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    data: detailData,
    isLoading: detailLoading,
    isFetching: detailFetching,
    refetch: refetchDetail,
  } = useAircraftDetailQuery(id);

  const {
    data: trackData,
    refetch: refetchTrack,
  } = useAircraftTrackQuery(id);

  const {
    data: flightHistoryData,
    refetch: refetchHistory,
  } = useFlightsByAircraftQuery(id);

  const aircraft: AircraftDetail | null = detailData ?? null;
  const isLive = Boolean(detailData);
  const flightHistory = flightHistoryData || [];
  const loading = detailLoading || detailFetching;

  const loadAircraftDetails = useCallback(() => {
    refetchDetail();
    refetchTrack();
    refetchHistory();
  }, [refetchDetail, refetchTrack, refetchHistory]);

  if (loading && !aircraft) {
    return (
      <Box
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <CircularProgress sx={{ color: "primary.main" }} />
        <Typography variant="body2" color="text.secondary">
          {t("aircraftDetail.fetching")}
        </Typography>
      </Box>
    );
  }

  if (!aircraft) {
    return (
      <Box
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <Typography variant="h6" color="text.secondary">
          {t("aircraftDetail.notFound", { id: id ?? "" })}
        </Typography>
        <Button variant="outlined" onClick={() => navigate("/airplane")}>
          {t("aircraftDetail.backToFleet")}
        </Button>
      </Box>
    );
  }

  const lastUpdate = aircraft.lastUpdate
    ? formatDateTime(new Date(aircraft.lastUpdate), language)
    : t("common.live");
  const headingLabel = `${formatDigits(aircraft.heading_deg, language)}°`;
  const verticalRate = aircraft.vertical_rate_fpm
    ? `${aircraft.vertical_rate_fpm > 0 ? "+" : ""}${formatNumber(aircraft.vertical_rate_fpm, language)} ${t("common.fpm")}`
    : t("aircraftDetail.levelFlight");

  // Use waypoints from track if available, else aircraft path
  const waypoints = trackData?.waypoints?.length
    ? trackData.waypoints
    : (aircraft.path || []).map((p) => ({
        lat: p[0],
        lon: p[1],
        altitude_ft: aircraft.altitude_ft,
      }));

  return (
    <Box
      sx={{
        height: "100%",
        overflow: "auto",
        bgcolor: "background.default",
      }}
    >
      <Box
        sx={{
          position: "relative",
          height: { xs: 220, md: 300 },
          overflow: "hidden",
        }}
      >
        <AircraftThumb
          aircraftType={aircraft.aircraftType}
          iconSize={340}
          sx={{
            animation: "heroZoom 8s ease-out forwards",
            "@keyframes heroZoom": {
              from: { transform: "scale(1.1)" },
              to: { transform: "scale(1)" },
            },
          }}
        />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to top, #0f1113 0%, rgba(15,17,19,0.6) 50%, rgba(15,17,19,0.3) 100%)",
          }}
        />
        <IconButton
          onClick={() => navigate("/airplane")}
          sx={{
            position: "absolute",
            top: 16,
            left: 16,
            bgcolor: "rgba(0,0,0,0.5)",
            color: "#fff",
            "&:hover": { bgcolor: "rgba(0,0,0,0.7)" },
          }}
        >
          <ArrowBack />
        </IconButton>

        <Tooltip title={t("aircraftDetail.refreshTelemetry")}>
          <IconButton
            onClick={loadAircraftDetails}
            disabled={loading}
            sx={{
              position: "absolute",
              top: 16,
              right: 16,
              bgcolor: "rgba(0,0,0,0.5)",
              color: "#fff",
              "&:hover": { bgcolor: "rgba(0,0,0,0.7)" },
            }}
          >
            {loading ? (
              <CircularProgress size={18} sx={{ color: "primary.main" }} />
            ) : (
              <Refresh fontSize="small" />
            )}
          </IconButton>
        </Tooltip>

        <Fade in timeout={600}>
          <Box sx={{ position: "absolute", bottom: 24, left: 24, right: 24 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
              <AirplanemodeActive sx={{ color: "primary.main" }} />
              <Typography variant="h4" fontWeight={800} color="#fff">
                {aircraft.callsign}
              </Typography>
              <Chip
                label={aircraft.aircraftType}
                size="small"
                sx={{ bgcolor: "primary.main", color: "#fff", fontWeight: 600 }}
              />
              <Chip
                label={isLive ? t("aircraftDetail.liveAdsb") : t("aircraftDetail.airspaceRecord")}
                size="small"
                sx={{
                  bgcolor: isLive ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.1)",
                  color: isLive ? "#4ade80" : "#fff",
                  fontWeight: 600,
                  fontSize: "0.65rem",
                  height: 22,
                }}
              />
            </Stack>
            <Typography variant="body1" color="rgba(255,255,255,0.75)">
              {aircraft.airline} · {aircraft.id.toUpperCase()}{" "}
              {aircraft.country ? `· ${aircraft.country}` : ""}
            </Typography>
          </Box>
        </Fade>
      </Box>

      <Box sx={{ maxWidth: 900, mx: "auto", px: { xs: 2, md: 4 }, py: 4 }}>
        <Fade in timeout={700}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ sm: "center" }}
            justifyContent="space-between"
            mb={3}
          >
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: "#1d1f20",
                border: "1px solid rgba(255,255,255,0.08)",
                flex: 1,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                <Flight sx={{ color: "primary.main", fontSize: 20 }} />
                <Typography variant="overline" sx={{ color: pageMuted }}>
                  {t("aircraftDetail.route")}
                </Typography>
              </Stack>
              <Typography variant="h6" fontWeight={700} sx={{ color: pageText }}>
                {aircraft.origin_city} → {aircraft.destination_city}
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<Explore />}
              onClick={() => navigate(`/?select=${aircraft.id}`)}
              sx={{ py: 1.25, px: 3, fontWeight: 600, flexShrink: 0 }}
            >
              {t("aircraftDetail.viewOnMap")}
            </Button>
          </Stack>
        </Fade>

        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5, color: pageText }}>
          {t("aircraftDetail.liveTelemetry")}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr 1fr",
              sm: "repeat(3, 1fr)",
              md: "repeat(6, 1fr)",
            },
            gap: 1.5,
            mb: 3,
          }}
        >
          <InfoBlock
            icon={<Terrain sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.altitude")}
            value={aircraft.altitude_ft != null ? `${formatNumber(aircraft.altitude_ft, language)} ${t("common.ft")}` : "—"}
            delay={0}
          />
          <InfoBlock
            icon={<Speed sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.speed")}
            value={`${formatNumber(aircraft.speed_kts, language)} ${t("common.kts")}`}
            delay={60}
          />
          <InfoBlock
            icon={<Route sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.heading")}
            value={headingLabel}
            delay={120}
          />
          <InfoBlock
            icon={<VerticalAlignTop sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.vertRate")}
            value={verticalRate}
            delay={180}
          />
          <InfoBlock
            icon={<Radio sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.squawk")}
            value={aircraft.squawk || "1200"}
            delay={240}
          />
          <InfoBlock
            icon={<Schedule sx={{ fontSize: 18, color: "primary.main" }} />}
            label={t("aircraftDetail.lastUpdate")}
            value={lastUpdate}
            delay={300}
          />
        </Box>

        {/* Current Position & Waypoint Trajectory */}
        <Fade in timeout={900}>
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: "#1d1f20",
              border: "1px solid rgba(255,255,255,0.08)",
              mb: 3,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
              <LocationOn sx={{ color: "primary.main" }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: pageText }}>
                {t("aircraftDetail.coordinatesAndSensors")}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: pageMuted }} gutterBottom>
              {t("aircraftDetail.latitude")}: {formatDigits(aircraft.lat.toFixed(4), language)}° · {t("aircraftDetail.longitude")}: {formatDigits(aircraft.lon.toFixed(4), language)}°
              {aircraft.position_source ? ` · ${t("aircraftDetail.source")}: ${aircraft.position_source}` : ""}
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ color: pageText }}>
              {t("aircraftDetail.trajectoryWaypoints", {
                count: formatNumber(waypoints.length, language) as unknown as number,
              })}
            </Typography>
            <Stack spacing={0.75} sx={{ mt: 1, maxHeight: 220, overflow: "auto" }}>
              {waypoints.map((point, i) => (
                <Grow in key={i} timeout={300 + i * 30}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      py: 0.75,
                      px: 1.5,
                      borderRadius: 1.5,
                      bgcolor: "rgba(255,255,255,0.06)",
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Chip
                        label={formatNumber(i + 1, language)}
                        size="small"
                        sx={{
                          width: 28,
                          height: 24,
                          fontSize: "0.7rem",
                          bgcolor: "primary.main",
                          color: "#fff",
                        }}
                      />
                      <Typography variant="body2" sx={{ color: pageText }}>
                        {formatDigits(`${point.lat.toFixed(3)}°, ${point.lon.toFixed(3)}°`, language)}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" sx={{ color: pageMuted }}>
                      {point.altitude_ft != null
                        ? `${formatNumber(point.altitude_ft, language)} ${t("common.ft")}`
                        : aircraft.altitude_ft != null
                          ? `${formatNumber(aircraft.altitude_ft, language)} ${t("common.ft")}`
                          : "—"}
                    </Typography>
                  </Box>
                </Grow>
              ))}
            </Stack>
          </Box>
        </Fade>

        {/* Extended Technical Details */}
        <Fade in timeout={1000}>
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: "#1d1f20",
              border: "1px solid rgba(255,255,255,0.08)",
              mb: 3,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={1}>
              <Sensors sx={{ color: "primary.main", fontSize: 20 }} />
              <Typography variant="subtitle2" fontWeight={700} sx={{ color: pageText }}>
                {t("aircraftDetail.technicalSpecs")}
              </Typography>
            </Stack>
            <Stack spacing={1} sx={{ mt: 1.5 }}>
              {[
                [t("aircraftDetail.transponderHex"), aircraft.id.toUpperCase()],
                [t("aircraftDetail.callsign"), aircraft.callsign],
                [t("aircraftDetail.airlineOperator"), aircraft.airline],
                [t("aircraftDetail.aircraftType"), aircraft.aircraftType],
                [t("aircraftDetail.originCountry"), aircraft.country || "Iran"],
                [t("aircraftDetail.squawkMode"), aircraft.squawk || "1200"],
                [t("aircraftDetail.positionSource"), aircraft.position_source || "ADS-B Transponder"],
                [
                  t("aircraftDetail.flightStatus"),
                  aircraft.on_ground ? t("aircraftDetail.onGround") : t("aircraftDetail.enRoute"),
                ],
              ].map(([label, value], i) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 0.75,
                    borderBottom:
                      i < 7 ? "1px solid rgba(255,255,255,0.06)" : "none",
                  }}
                >
                  <Typography variant="body2" sx={{ color: pageMuted }}>
                    {label}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ color: pageText }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        </Fade>

        {/* Flight History if available from AirLabs */}
        {flightHistory.length > 0 && (
          <Fade in timeout={1100}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: 2,
                bgcolor: "#1d1f20",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                <History sx={{ color: "primary.main", fontSize: 20 }} />
                <Typography variant="subtitle2" fontWeight={700} sx={{ color: pageText }}>
                  {t("aircraftDetail.recentOps")}
                </Typography>
              </Stack>
              <Stack spacing={1}>
                {flightHistory.slice(0, 5).map((f, i) => (
                  <Box
                    key={i}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: "rgba(255,255,255,0.04)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FlightTakeoff sx={{ fontSize: 16, color: "primary.main" }} />
                      <Typography variant="body2" sx={{ color: pageText }}>
                        {f.dep_iata || f.dep_icao || t("aircraftDetail.origin")} → {f.arr_iata || f.arr_icao || t("aircraftDetail.destination")}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" sx={{ color: pageMuted }}>
                      {f.updated ? formatDate(new Date(f.updated * 1000), language) : t("common.active")}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          </Fade>
        )}
      </Box>
    </Box>
  );
}
