import {
  Avatar,
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Typography,
  Paper,
  Chip,
  Tooltip,
  Alert,
} from "@mui/material";
import { Link, useLocation } from "react-router-dom";
import { useUsers } from "../../lib/UsersContext";
import { fullName, initials } from "../../lib/format";
import LoadState from "../LoadState";
export default function UserList({ compact = false }) {
  const state = useUsers();
  const { pathname } = useLocation();
  if (state.loading || state.error) return <LoadState {...state} />;
  const stats = new Map((state.stats.data || []).map((s) => [s._id, s]));
  const bubbles = (user) => (
    <Box sx={{ display: "flex", gap: 0.5, flexShrink: 0 }}>
      <Tooltip title="Number of photos">
        <Chip
          component={Link}
          to={`/photos/${user._id}`}
          clickable
          size="small"
          label={stats.get(user._id)?.photo_count ?? "…"}
          aria-label={`Photos by ${fullName(user)}`}
          sx={{ bgcolor: "#d9efdd", color: "#21622b" }}
        />
      </Tooltip>
      <Tooltip title="Comments authored by this user">
        <Chip
          component={Link}
          to={`/comments/${user._id}`}
          clickable
          size="small"
          label={stats.get(user._id)?.comment_count ?? "…"}
          aria-label={`Comments by ${fullName(user)}`}
          sx={{ bgcolor: "#fbe0e0", color: "#a42b2b" }}
        />
      </Tooltip>
    </Box>
  );
  return (
    <>
      {state.stats.error && (
        <Alert severity="warning">Photo/comment counts unavailable.</Alert>
      )}
      {compact ? (
        <>
          <Typography variant="caption" sx={{ px: 2 }}>
            Green: photos · Red: comments
          </Typography>
          <List aria-label="People navigation">
            {state.data.map((user) => (
              <ListItem key={user._id} disablePadding sx={{ px: 1 }}>
                <ListItemButton
                  component={Link}
                  to={`/users/${user._id}`}
                  selected={pathname.split("/")[2] === user._id}
                  sx={{ minWidth: 0, borderRadius: 2, px: 1 }}
                >
                  <ListItemAvatar sx={{ minWidth: 42 }}>
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: "#e3ece5",
                        color: "#235c50",
                        fontSize: 13,
                      }}
                    >
                      {initials(user)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={fullName(user)}
                    primaryTypographyProps={{ fontSize: 14 }}
                  />
                </ListItemButton>
                {bubbles(user)}
              </ListItem>
            ))}
          </List>
        </>
      ) : (
        <>
          <Typography className="eyebrow">PHOTO SHARING / COMMUNITY</Typography>
          <Typography variant="h4">A few people. Many stories.</Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
            Explore profiles, photos and conversations.
          </Typography>
          {!state.data.length && (
            <Alert severity="info">
              No users found. Restart the server to load the sample data.
            </Alert>
          )}
          <Box className="people-grid">
            {state.data.map((user) => (
              <Paper key={user._id} className="person-card">
                <Box
                  component={Link}
                  to={`/users/${user._id}`}
                  sx={{
                    textDecoration: "none",
                    color: "inherit",
                    display: "block",
                    mb: 2,
                  }}
                >
                  <Avatar sx={{ mb: 2, bgcolor: "#e3ece5", color: "#235c50" }}>
                    {initials(user)}
                  </Avatar>
                  <Typography variant="h6">{fullName(user)}</Typography>
                  <Typography color="primary">View profile →</Typography>
                </Box>
                {bubbles(user)}
              </Paper>
            ))}
          </Box>
        </>
      )}
    </>
  );
}
