import { Box, Typography } from "@mui/material";

export const POPUP_MUTED = "rgba(255,255,255,0.55)";
export const POPUP_TEXT = "rgba(255,255,255,0.92)";

export function PopupInfoRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.4 }}>
      <Typography variant="caption" sx={{ color: POPUP_MUTED }}>
        {label}
      </Typography>
      <Typography variant="caption" fontWeight={600} sx={{ color: POPUP_TEXT }}>
        {value}
      </Typography>
    </Box>
  );
}
