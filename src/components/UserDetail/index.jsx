import { Avatar, Box, Button, Paper, Typography, Divider } from "@mui/material";
import { Link, useParams } from "react-router-dom";
import useModel from "../../lib/useModel";
import { fullName, initials } from "../../lib/format";
import LoadState from "../LoadState";
export default function UserDetail() {
  const { userId } = useParams();
  const state = useModel(`/user/${encodeURIComponent(userId)}`);
  if (state.loading || state.error) return <LoadState {...state} />;
  const user = state.data;
  return (
    <>
      <Typography className="eyebrow">COMMUNITY / PROFILE</Typography>
      <Paper className="profile-card">
        <Box className="profile-banner" />
        <Box sx={{ p: { xs: 3, sm: 5 }, pt: 0 }}>
          <Avatar
            sx={{
              width: 88,
              height: 88,
              mt: -5,
              mb: 2,
              border: "5px solid white",
              bgcolor: "#dbe8db",
              color: "#235c50",
              fontSize: 30,
            }}
          >
            {initials(user)}
          </Avatar>
          <Typography variant="h4">{fullName(user)}</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {user.occupation}
          </Typography>
          <Divider sx={{ my: 3 }} />
          <Box className="profile-meta">
            <Box>
              <Typography className="eyebrow">LOCATION</Typography>
              <Typography>{user.location || "Not specified"}</Typography>
            </Box>
            <Box>
              <Typography className="eyebrow">OCCUPATION</Typography>
              <Typography>{user.occupation || "Not specified"}</Typography>
            </Box>
          </Box>
          <Typography className="eyebrow" sx={{ mt: 4 }}>
            ABOUT
          </Typography>
          <Typography sx={{ maxWidth: 650, whiteSpace: "pre-wrap" }}>
            {user.description || "No description yet."}
          </Typography>
          <Button
            variant="contained"
            component={Link}
            to={`/photos/${userId}`}
            sx={{ mt: 4, px: 3, py: 1.3 }}
          >
            View photos →
          </Button>
        </Box>
      </Paper>
    </>
  );
}
