import CloseIcon from "@mui/icons-material/Close";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import { Box, Button, IconButton, Paper, Slide, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePwa } from "../../context/PwaContext";

const SHOW_DELAY_MS = 4500;

export default function PwaInstallBanner() {
  const { t } = useTranslation();
  const {
    isInstalled,
    canPromptInstall,
    isIos,
    isBannerDismissed,
    dismissBanner,
    promptInstall,
  } = usePwa();

  const [readyToShow, setReadyToShow] = useState(false);

  const eligible =
    !isInstalled && !isBannerDismissed && (canPromptInstall || isIos);

  useEffect(() => {
    if (!eligible) {
      setReadyToShow(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setReadyToShow(true);
    }, SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [eligible]);

  if (!eligible) return null;

  return (
    <Box
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: "calc(16px + env(safe-area-inset-bottom, 0px))",
        zIndex: 1450,
        display: "flex",
        justifyContent: "center",
        px: 1.5,
        pointerEvents: "none",
      }}
    >
      <Slide direction="up" in={readyToShow} mountOnEnter unmountOnExit>
        <Paper
          elevation={10}
          role="region"
          aria-label={t("pwa.bannerTitle")}
          sx={{
            pointerEvents: "auto",
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 1.75,
            py: 1.25,
            maxWidth: "100%",
            width: { xs: "100%", sm: 390 },
            borderRadius: 3,
            bgcolor: "rgba(15, 18, 24, 0.92)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.55)",
          }}
        >
          <Box
            component="img"
            src="/pwa/icon-192.png"
            alt={t("app.name")}
            sx={{
              width: 40,
              height: 40,
              borderRadius: "10px",
              flexShrink: 0,
              boxShadow: "0 0 0 1px rgba(255, 255, 255, 0.1)",
            }}
          />

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              fontWeight={700}
              noWrap
              sx={{ color: "text.primary", lineHeight: 1.25 }}
            >
              {t("pwa.bannerTitle")}
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{ color: "text.secondary", display: "block" }}
            >
              {t("pwa.bannerSubtitle")}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="small"
            startIcon={<InstallMobileIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              void promptInstall();
            }}
            sx={{
              borderRadius: 2,
              px: 1.5,
              py: 0.65,
              fontSize: "0.75rem",
              fontWeight: 600,
              textTransform: "none",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {t("pwa.installButton")}
          </Button>

          <IconButton
            size="small"
            onClick={dismissBanner}
            aria-label={t("common.cancel")}
            sx={{ color: "text.secondary", p: 0.5, flexShrink: 0 }}
          >
            <CloseIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Paper>
      </Slide>
    </Box>
  );
}
