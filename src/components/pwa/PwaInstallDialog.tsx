import AddBoxOutlinedIcon from "@mui/icons-material/AddBoxOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CloseIcon from "@mui/icons-material/Close";
import DownloadForOfflineOutlinedIcon from "@mui/icons-material/DownloadForOfflineOutlined";
import IosShareIcon from "@mui/icons-material/IosShare";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PhoneIphoneIcon from "@mui/icons-material/PhoneIphone";
import SpeedIcon from "@mui/icons-material/Speed";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { usePwa } from "../../context/PwaContext";

export default function PwaInstallDialog() {
  const { t } = useTranslation();
  const {
    installDialogOpen,
    closeInstallDialog,
    canPromptInstall,
    isIos,
    isAndroid,
    isInstalled,
    promptInstall,
  } = usePwa();

  return (
    <Dialog
      open={installDialogOpen}
      onClose={closeInstallDialog}
      maxWidth="xs"
      fullWidth
      sx={{ zIndex: 1500 }}
      PaperProps={{
        sx: {
          bgcolor: "rgba(15, 18, 24, 0.96)",
          backdropFilter: "blur(18px)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: 3,
          backgroundImage: "none",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.65)",
        },
      }}
    >
      <DialogContent sx={{ p: 3, position: "relative" }}>
        <IconButton
          onClick={closeInstallDialog}
          size="small"
          aria-label={t("common.cancel")}
          sx={{
            position: "absolute",
            top: 12,
            insetInlineEnd: 12,
            color: "text.secondary",
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>

        <Stack spacing={2.5} alignItems="center" textAlign="center">
          <Box
            component="img"
            src="/pwa/icon-192.png"
            alt={t("app.name")}
            sx={{
              width: 68,
              height: 68,
              borderRadius: "18px",
              boxShadow:
                "0 10px 28px rgba(56, 189, 248, 0.22), 0 0 0 1px rgba(255, 255, 255, 0.1)",
            }}
          />

          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
              {t("pwa.dialogTitle")}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t("pwa.dialogSubtitle")}
            </Typography>
          </Box>

          <Stack
            spacing={1}
            sx={{
              width: "100%",
              p: 1.5,
              borderRadius: 2,
              bgcolor: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.06)",
              textAlign: "start",
            }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <FullscreenIcon sx={{ fontSize: 18, color: "primary.light" }} />
              <Typography variant="caption" color="text.primary">
                {t("pwa.benefitFullscreen")}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <PhoneIphoneIcon sx={{ fontSize: 18, color: "primary.light" }} />
              <Typography variant="caption" color="text.primary">
                {t("pwa.benefitHomeScreen")}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <SpeedIcon sx={{ fontSize: 18, color: "primary.light" }} />
              <Typography variant="caption" color="text.primary">
                {t("pwa.benefitFastLaunch")}
              </Typography>
            </Stack>
          </Stack>

          {isInstalled ? (
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{
                py: 1,
                px: 2,
                borderRadius: 2,
                bgcolor: "rgba(34, 197, 94, 0.12)",
                color: "#4ade80",
              }}
            >
              <CheckCircleOutlineIcon fontSize="small" />
              <Typography variant="body2" fontWeight={600}>
                {t("pwa.alreadyInstalled")}
              </Typography>
            </Stack>
          ) : canPromptInstall ? (
            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={<DownloadForOfflineOutlinedIcon />}
              onClick={() => {
                void promptInstall();
              }}
              sx={{
                borderRadius: 2,
                py: 1.2,
                fontWeight: 600,
                textTransform: "none",
              }}
            >
              {t("pwa.installNow")}
            </Button>
          ) : isIos ? (
            <Stack
              spacing={1.25}
              sx={{
                width: "100%",
                p: 1.75,
                borderRadius: 2,
                bgcolor: "rgba(56, 189, 248, 0.08)",
                border: "1px solid rgba(56, 189, 248, 0.2)",
                textAlign: "start",
              }}
            >
              <Typography variant="caption" fontWeight={700} color="primary.light">
                {t("pwa.iosGuideTitle")}
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <IosShareIcon sx={{ fontSize: 18, color: "primary.light" }} />
                <Typography variant="caption" color="text.secondary">
                  {t("pwa.iosStep1")}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <AddBoxOutlinedIcon sx={{ fontSize: 18, color: "primary.light" }} />
                <Typography variant="caption" color="text.secondary">
                  {t("pwa.iosStep2")}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <CheckCircleOutlineIcon sx={{ fontSize: 18, color: "primary.light" }} />
                <Typography variant="caption" color="text.secondary">
                  {t("pwa.iosStep3")}
                </Typography>
              </Stack>
            </Stack>
          ) : (
            <Stack
              spacing={1}
              sx={{
                width: "100%",
                p: 1.75,
                borderRadius: 2,
                bgcolor: "rgba(56, 189, 248, 0.08)",
                border: "1px solid rgba(56, 189, 248, 0.2)",
                textAlign: "start",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <MoreVertIcon sx={{ fontSize: 18, color: "primary.light" }} />
                <Typography variant="caption" fontWeight={700} color="primary.light">
                  {isAndroid ? t("pwa.androidGuideTitle") : t("pwa.desktopGuideTitle")}
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {isAndroid ? t("pwa.androidGuideBody") : t("pwa.desktopGuideBody")}
              </Typography>
            </Stack>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
