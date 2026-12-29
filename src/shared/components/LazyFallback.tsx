import { Box, keyframes } from "@mui/material";
import { useTranslation } from "react-i18next";

const spinOrbit = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

export default function LazyFallback({ fullHeight = false }: { fullHeight?: boolean }) {
  const { t } = useTranslation();
  return (
    <Box
      role="status"
      aria-label={t("app.loading")}
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: fullHeight ? "100%" : 120,
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: 28,
          height: 28,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Box
          component="svg"
          viewBox="0 0 32 32"
          fill="none"
          sx={{
            width: 28,
            height: 28,
            animation: `${spinOrbit} 0.9s linear infinite`,
            "@media (prefers-reduced-motion: reduce)": {
              animation: "none",
            },
          }}
        >
          <circle
            cx="16"
            cy="16"
            r="13"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="2"
          />
          <circle
            cx="16"
            cy="16"
            r="13"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="24 60"
          />
        </Box>
      </Box>
    </Box>
  );
}
