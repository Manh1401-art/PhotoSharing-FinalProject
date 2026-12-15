import { Alert, Box, CircularProgress } from "@mui/material";
export default function LoadState({ loading, error }) {
  if (loading)
    return (
      <Box role="status" sx={{ p: 3 }}>
        <CircularProgress size={24} aria-label="Loading" /> Loading…
      </Box>
    );
  if (error)
    return (
      <Alert severity="error">
        {error} Please check the URL or reload to try again.
      </Alert>
    );
  return null;
}
