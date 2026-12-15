import { useState } from "react";
import {
  Alert,
  Button,
  TextField,
  Paper,
  Typography,
  Stack,
  Box,
} from "@mui/material";
import { post } from "../../lib/fetchModelData";
import { STUDENT_NAME } from "../../config";
const fields = [
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["location", "Location"],
  ["occupation", "Occupation"],
  ["description", "Description"],
];
export default function LoginRegister({ onLogin, initialError }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  function switchForm() {
    setRegister(!register);
    setError("");
    setNotice("");
  }
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setError("");
    setNotice("");
    if (register && data.password !== data.confirm)
      return setError("Passwords do not match.");
    delete data.confirm;
    setBusy(true);
    try {
      if (register) {
        await post("/user", data);
        form.reset();
        setRegister(false);
        setNotice("Registration successful. Log in with your new account.");
      } else onLogin(await post("/admin/login", data));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className="guest-header">
        <strong>{STUDENT_NAME} / Photo Sharing</strong>
        <span>Please Login</span>
      </header>
      <main className="welcome">
        <Paper className="auth-card">
          <section className="cover">
            <svg viewBox="0 0 400 360" aria-hidden="true">
              <circle cx="253" cy="94" r="60" fill="#ffe6a6" />
              <path d="M0 232L123 85L315 294H0Z" fill="#8aad91" />
              <path d="M0 261L210 167L400 280V360H0Z" fill="#407569" />
              <path d="M0 324L400 194V360H0Z" fill="#183f38" />
            </svg>
            <div>
              <small>PHOTO JOURNAL</small>
              <h1>Shared light.</h1>
              <p>Collect your photos and follow the stories behind them.</p>
            </div>
          </section>
          <Stack
            component="form"
            key={String(register)}
            onSubmit={submit}
            spacing={2.2}
            sx={{ p: { xs: 3, sm: 5 }, justifyContent: "center" }}
          >
            <Typography variant="h4" component="h2">
              {register ? "Create account" : "Welcome back"}
            </Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {notice && <Alert severity="success">{notice}</Alert>}
            <TextField
              required
              name="login_name"
              label="Login name"
              autoComplete="username"
            />
            <TextField
              required
              type="password"
              name="password"
              label="Password"
              autoComplete={register ? "new-password" : "current-password"}
            />
            {register && (
              <>
                <TextField
                  required
                  type="password"
                  name="confirm"
                  label="Confirm password"
                  autoComplete="new-password"
                />
                <Box className="details-grid">
                  {fields.map(([name, label]) => (
                    <TextField
                      key={name}
                      required={name.endsWith("_name")}
                      name={name}
                      label={label}
                      multiline={name === "description"}
                    />
                  ))}
                </Box>
              </>
            )}
            <Button
              size="large"
              variant="contained"
              type="submit"
              disabled={busy}
            >
              {register ? "Register Me" : "Login"}
            </Button>
            <Button disabled={busy} onClick={switchForm}>
              {register ? "Back to login" : "Create account"}
            </Button>
          </Stack>
        </Paper>
      </main>
    </>
  );
}
