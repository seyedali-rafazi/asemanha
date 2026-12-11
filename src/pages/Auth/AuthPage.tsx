import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowBack,
  CheckCircleOutline,
  EmailOutlined,
  LockOutlined,
  Logout,
  PersonOutline,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { ApiError } from "../../services/apiClient";
import { getGoogleOAuthLoginUrl } from "../../services/authApi";

type AuthMode = "login" | "register";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: "Google Sign-In is not configured on the server yet.",
  access_denied: "Google sign-in was cancelled.",
  invalid_state: "Sign-in session expired or is invalid. Please try again.",
  missing_code: "Google did not return an authorization code. Please try again.",
  token_exchange_failed: "Failed to verify your Google account. Please try again.",
  userinfo_failed: "Could not load your Google profile. Please try again.",
  oauth_network_error: "Network error while contacting Google. Please try again.",
  missing_email: "Your Google account did not provide an email address.",
  email_not_verified: "Your Google email address is not verified.",
  account_deactivated: "Your account is deactivated.",
};

function GoogleIcon() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      sx={{ width: 18, height: 18, flexShrink: 0 }}
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.27a7.21 7.21 0 0 1 0-4.54v-3.1H1.25a12 12 0 0 0 0 10.74l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.88 8.86 4.76 12 4.76z"
      />
    </Box>
  );
}

const authFieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#111315",
    borderRadius: 2,
  },
  "& input:-webkit-autofill, & input:-webkit-autofill:hover, & input:-webkit-autofill:focus, & input:-webkit-autofill:active":
    {
      WebkitBoxShadow: "0 0 0 1000px #111315 inset !important",
      WebkitTextFillColor: "rgba(255, 255, 255, 0.92) !important",
      caretColor: "rgba(255, 255, 255, 0.92)",
      borderRadius: 0,
      transition: "background-color 99999s ease-in-out 0s",
    },
};

export default function AuthPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, login, register, loginWithToken, logout } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthRedirecting, setOauthRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const oauthError = searchParams.get("oauth_error");
    if (oauthError) {
      setErrorMessage(
        OAUTH_ERROR_MESSAGES[oauthError] || "Google sign-in failed. Please try again."
      );
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;

    const hashParams = new URLSearchParams(hash);
    const accessToken = hashParams.get("access_token");
    if (!accessToken) return;

    window.history.replaceState(null, "", window.location.pathname);
    let cancelled = false;
    setOauthRedirecting(true);
    setErrorMessage(null);

    loginWithToken(accessToken)
      .then((loggedInUser) => {
        if (!cancelled) {
          toast.success(`Welcome, ${loggedInUser.full_name || loggedInUser.email}`);
          navigate("/", { replace: true });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to complete Google sign-in."
          );
          setOauthRedirecting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loginWithToken, navigate]);

  const handleGoogleContinue = () => {
    setErrorMessage(null);
    setOauthRedirecting(true);
    window.location.assign(getGoogleOAuthLoginUrl());
  };

  const handleModeChange = (_: unknown, nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    if (mode === "register") {
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const loggedInUser = await login({ email: trimmedEmail, password });
        toast.success(`Welcome back, ${loggedInUser.full_name || loggedInUser.email}`);
      } else {
        const registeredUser = await register({
          email: trimmedEmail,
          password,
          full_name: fullName.trim() || undefined,
        });
        toast.success(`Account created! Welcome, ${registeredUser.full_name || registeredUser.email}`);
      }
      navigate("/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Authentication failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info("Signed out successfully");
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
        }}
      >
        <CircularProgress size={32} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height: "100%",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
        py: 1.5,
        overflow: "auto",
        background:
          "radial-gradient(circle at 20% 20%, rgba(25, 118, 210, 0.14), transparent 45%), radial-gradient(circle at 80% 80%, rgba(66, 165, 245, 0.08), transparent 45%), #0f1113",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 410,
          p: { xs: 2.5, sm: 3 },
          bgcolor: "#16181a",
          border: "1px solid",
          borderColor: "rgba(255, 255, 255, 0.09)",
          borderRadius: 3,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
        }}
      >
        {/* Header / Brand */}
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 2 }}>
          <Box
            component="img"
            src="/Asemanyar-logo.png"
            alt="Asemanyar"
            sx={{
              width: 68,
              height: 68,
              objectFit: "contain",
              borderRadius: 2.5,
              bgcolor: "#071022",
              border: "1px solid rgba(66, 165, 245, 0.35)",
              boxShadow: "0 6px 20px rgba(25, 118, 210, 0.25)",
              mb: 1,
            }}
          />
          <Typography variant="h6" fontWeight={700} color="text.primary" sx={{ lineHeight: 1.2 }}>
            Asemanyar
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.4 }}>
            {isAuthenticated
              ? "Manage your account session"
              : mode === "login"
                ? "Sign in to access your flight workspace"
                : "Create a new account to get started"}
          </Typography>
        </Box>

        {isAuthenticated && user ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                p: 2,
                borderRadius: 2,
                bgcolor: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <Avatar
                src={user.avatar_url ?? undefined}
                sx={{
                  width: 48,
                  height: 48,
                  bgcolor: "primary.main",
                  fontWeight: 700,
                }}
              >
                {(user.full_name || user.email).charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="subtitle1" fontWeight={700} noWrap>
                  {user.full_name || "Asemanyar Pilot"}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {user.email}
                </Typography>
                <Chip
                  icon={<CheckCircleOutline sx={{ fontSize: 14 }} />}
                  label="Signed In"
                  size="small"
                  color="success"
                  variant="outlined"
                  sx={{ mt: 0.75, height: 22, fontSize: "0.7rem" }}
                />
              </Box>
            </Box>

            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={<ArrowBack />}
              onClick={() => navigate("/")}
              sx={{ textTransform: "none", fontWeight: 600, py: 1.2 }}
            >
              Go to Live Map
            </Button>

            <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.08)" }} />

            <Button
              variant="outlined"
              color="error"
              fullWidth
              startIcon={<Logout />}
              onClick={handleLogout}
              sx={{ textTransform: "none", fontWeight: 600 }}
            >
              Sign Out
            </Button>
          </Box>
        ) : (
          <>
            <Tabs
              value={mode}
              onChange={handleModeChange}
              variant="fullWidth"
              sx={{
                mb: 2,
                bgcolor: "rgba(255, 255, 255, 0.04)",
                borderRadius: 2,
                p: 0.4,
                minHeight: 38,
                "& .MuiTabs-indicator": { display: "none" },
                "& .MuiTab-root": {
                  minHeight: 32,
                  py: 0.5,
                  borderRadius: 1.5,
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.84rem",
                  color: "text.secondary",
                  "&.Mui-selected": {
                    bgcolor: "primary.main",
                    color: "#fff",
                  },
                },
              }}
            >
              <Tab value="login" label="Sign In" />
              <Tab value="register" label="Create Account" />
            </Tabs>

            {errorMessage && (
              <Alert severity="error" sx={{ mb: 1.5, py: 0.25, borderRadius: 2 }}>
                {errorMessage}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {mode === "register" && (
                <TextField
                  label="Full Name (Optional)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  fullWidth
                  size="small"
                  autoComplete="name"
                  sx={authFieldSx}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonOutline fontSize="small" sx={{ color: "text.secondary" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              )}

              <TextField
                label="Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                fullWidth
                size="small"
                autoComplete="email"
                sx={authFieldSx}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailOutlined fontSize="small" sx={{ color: "text.secondary" }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                label="Password"
                placeholder={mode === "register" ? "Minimum 6 characters" : undefined}
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                size="small"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                sx={authFieldSx}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlined fontSize="small" sx={{ color: "text.secondary" }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          edge="end"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {mode === "register" && (
                <TextField
                  label="Confirm Password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  fullWidth
                  size="small"
                  autoComplete="new-password"
                  sx={authFieldSx}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlined fontSize="small" sx={{ color: "text.secondary" }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              )}

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={submitting || oauthRedirecting}
                sx={{
                  mt: 0.5,
                  py: 1,
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 2,
                }}
              >
                {submitting ? (
                  <CircularProgress size={20} color="inherit" />
                ) : mode === "login" ? (
                  "Sign In"
                ) : (
                  "Sign Up & Continue"
                )}
              </Button>
            </Box>

            <Divider
              sx={{
                my: 2,
                borderColor: "rgba(255, 255, 255, 0.08)",
                "&::before, &::after": {
                  borderColor: "rgba(255, 255, 255, 0.08)",
                },
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>
                or
              </Typography>
            </Divider>

            <Button
              type="button"
              variant="outlined"
              fullWidth
              disabled={submitting || oauthRedirecting}
              onClick={handleGoogleContinue}
              startIcon={
                oauthRedirecting ? <CircularProgress size={16} color="inherit" /> : <GoogleIcon />
              }
              sx={{
                py: 1,
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                color: "rgba(255, 255, 255, 0.92)",
                bgcolor: "rgba(255, 255, 255, 0.03)",
                borderColor: "rgba(255, 255, 255, 0.14)",
                "&:hover": {
                  bgcolor: "rgba(255, 255, 255, 0.07)",
                  borderColor: "rgba(255, 255, 255, 0.28)",
                },
              }}
            >
              {oauthRedirecting ? "Connecting to Google..." : "Continue with Google"}
            </Button>

            <Box sx={{ mt: 1.5, textAlign: "center" }}>
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBack fontSize="small" />}
                onClick={() => navigate("/")}
                sx={{ color: "text.secondary", textTransform: "none" }}
              >
                Back to Map
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Box>
  );
}
