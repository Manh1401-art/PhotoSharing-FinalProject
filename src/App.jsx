import { useState, useEffect } from "react";
import { Box, Paper, Typography, Button } from "@mui/material";
import {
  BrowserRouter,
  useNavigate,
  Routes,
  Route,
  Navigate,
  Link,
} from "react-router-dom";
import TopBar from "./components/TopBar";
import UserList from "./components/UserList";
import UserDetail from "./components/UserDetail";
import UserPhotos from "./components/UserPhotos";
import "./App.css";
import UserComments from "./components/UserComments";
import { UsersProvider } from "./lib/UsersContext";
import LoginRegister from "./components/LoginRegister";
import fetchModel from "./lib/fetchModelData";
export default function App() {
  return (
    <BrowserRouter>
      <Session />
    </BrowserRouter>
  );
}
function Session() {
  const [me, setMe] = useState(undefined);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    const ctrl = new AbortController();
    const clear = () => {
      setMe(null);
      setAdvanced(false);
      setError("");
    };
    window.addEventListener("signed-out", clear);
    fetchModel("/admin/session", { signal: ctrl.signal })
      .then((user) => {
        if (!ctrl.signal.aborted) setMe(user);
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setMe(null);
          setError(err.message === "Please Login" ? "" : err.message);
        }
      });
    return () => {
      ctrl.abort();
      window.removeEventListener("signed-out", clear);
    };
  }, []);
  // Deliberately reset on every page load; do not persist the feature flag.
  const [advanced, setAdvanced] = useState(false);
  if (me === undefined) return <Box sx={{ p: 4 }}>Loading…</Box>;
  if (!me)
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <LoginRegister
              initialError={error}
              onLogin={(user) => {
                setMe(user);
                navigate("/users/" + user._id, { replace: true });
              }}
            />
          }
        />
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    );
  return (
    <UsersProvider>
      <TopBar
        me={me}
        onLogout={() => {
          setMe(null);
          setAdvanced(false);
          setError("");
        }}
        onUpload={(id) => {
          setVersion((v) => v + 1);
          navigate("/photos/" + me._id + "/" + id);
        }}
        advanced={advanced}
        setAdvanced={setAdvanced}
      />
      <Box className="app-layout">
        <Paper component="aside" className="sidebar">
          <Typography className="eyebrow">COMMUNITY</Typography>
          <Typography variant="h6" sx={{ px: 2 }}>
            People
          </Typography>
          <UserList compact />
        </Paper>
        <Box component="main" className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/users" replace />} />
            <Route path="/comments/:userId" element={<UserComments />} />
            <Route path="/users" element={<UserList />} />
            <Route path="/users/:userId" element={<UserDetail />} />
            <Route
              path="/photos/:userId"
              element={<UserPhotos key={version} advanced={advanced} />}
            />
            <Route
              path="/photos/:userId/:photoId"
              element={<UserPhotos key={version} advanced={advanced} />}
            />
            <Route
              path="*"
              element={
                <Paper sx={{ p: 4 }}>
                  <Typography variant="h5">Page not found</Typography>
                  <Button component={Link} to="/users">
                    Back to people
                  </Button>
                </Paper>
              }
            />
          </Routes>
        </Box>
      </Box>
    </UsersProvider>
  );
}
