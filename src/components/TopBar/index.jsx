import { useState, useRef } from "react";
import { post } from "../../lib/fetchModelData";
import {
  AppBar,
  Button,
  Alert,
  Toolbar,
  Typography,
  Box,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { Link, useLocation, matchPath } from "react-router-dom";
import { useUsers } from "../../lib/UsersContext";
import { fullName } from "../../lib/format";
import { STUDENT_NAME } from "../../config";
export default function TopBar({
  me,
  onLogout,
  onUpload,
  advanced,
  setAdvanced,
}) {
  const file = useRef(null);
  const { refresh } = useUsers();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(e) {
    const image = e.target.files[0];
    e.target.value = "";
    if (!image) return;
    setError("");
    setBusy(true);
    try {
      const data = new FormData();
      data.append("uploadedphoto", image);
      const photo = await post("/photos/new", data);
      refresh();
      onUpload(photo._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await post("/admin/logout");
      onLogout();
    } catch (err) {
      if (err.message === "You are already logged out.") onLogout();
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const { pathname } = useLocation();
  const photoMatch = matchPath("/photos/:userId/*", pathname);
  const commentMatch = matchPath("/comments/:userId", pathname);
  const match =
    photoMatch || commentMatch || matchPath("/users/:userId", pathname);
  const { data: users, loading, error: loadError } = useUsers();
  const user = users?.find((u) => u._id === match?.params.userId);
  const context = match
    ? loading
      ? "Loading…"
      : loadError || !user
        ? "User not found"
        : `${photoMatch ? "Photos of " : commentMatch ? "Comments by " : ""}${fullName(user)}`
    : "People";
  return (
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: "#183f38" }}>
      <Toolbar className="top-toolbar">
        <Box sx={{ flex: 1 }}>
          <Typography
            component={Link}
            to="/users"
            sx={{
              color: "inherit",
              textDecoration: "none",
              fontSize: 21,
              fontWeight: 700,
            }}
          >
            {STUDENT_NAME}
            <Box component="span" sx={{ opacity: 0.6, fontWeight: 400 }}>
              {" "}
              / Photo Sharing
            </Box>
          </Typography>
        </Box>
        <Box className="top-context">
          <Typography data-testid="context">{context}</Typography>
          <FormControlLabel
            sx={{ mr: 0 }}
            control={
              <Checkbox
                size="small"
                checked={advanced}
                onChange={(event) => setAdvanced(event.target.checked)}
                sx={{ color: "#bdd4c8", "&.Mui-checked": { color: "#c6e9b7" } }}
              />
            }
            label={
              <Typography variant="caption">
                Enable Advanced Features
              </Typography>
            }
          />
        </Box>
        <Box className="actions">
          <Button component={Link} to={"/users/" + me._id} color="inherit">
            Hi {me.first_name}
          </Button>
          <input
            hidden
            type="file"
            ref={file}
            onChange={upload}
            accept="image/jpeg,image/png,image/gif,image/webp"
          />
          <Button
            disabled={busy}
            variant="contained"
            sx={{
              bgcolor: "#c6e9b7",
              color: "#183f38",
              "&:hover": { bgcolor: "#d9f0d0" },
            }}
            onClick={() => file.current.click()}
          >
            Add Photo
          </Button>
          <Button disabled={busy} color="inherit" onClick={logout}>
            Logout
          </Button>
        </Box>
      </Toolbar>
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
    </AppBar>
  );
}
