import { post } from "../../lib/fetchModelData";
import { useEffect, useState } from "react";
import {
  Alert,
  TextField,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Link as MuiLink,
  Stack,
  Typography,
} from "@mui/material";
import { Link, useNavigate, useParams } from "react-router-dom";
import useModel from "../../lib/useModel";
import { formatDate, fullName, initials } from "../../lib/format";
import LoadState from "../LoadState";
import { useUsers } from "../../lib/UsersContext";

function PhotoCard({ photo, user }) {
  const [comments, setComments] = useState(photo.comments || []);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { refresh } = useUsers();
  async function submit(e) {
    e.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const c = await post("/commentsOfPhoto/" + photo._id, { comment: value });
      setComments((old) => [...old, c]);
      setValue("");
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="photo-card" id={`photo-${photo._id}`}>
      <Box className="photo-image">
        <img
          src={`/images/${encodeURIComponent(photo.file_name)}`}
          alt={`${fullName(user)} — ${photo.file_name}`}
          onError={(event) => {
            event.currentTarget.alt = `Image unavailable: ${photo.file_name}`;
          }}
        />
      </Box>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          gap={2}
        >
          <Box>
            <Typography fontWeight={650}>{fullName(user)}</Typography>
            <Typography variant="body2" color="text.secondary">
              {formatDate(photo.date_time)}
            </Typography>
          </Box>
          <Chip
            label={`${comments.length} comments`}
            size="small"
            variant="outlined"
          />
        </Stack>
        <Divider sx={{ my: 3 }} />
        {comments.length === 0 && (
          <Typography color="text.secondary">No comments yet.</Typography>
        )}
        <Stack spacing={3}>
          {comments.map((comment) => (
            <Box key={comment._id} className="comment">
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: "#e3ece5",
                  color: "#235c50",
                  fontSize: 13,
                }}
              >
                {initials(comment.user)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <MuiLink
                  component={Link}
                  to={`/users/${comment.user._id}`}
                  underline="hover"
                  fontWeight={650}
                >
                  {fullName(comment.user)}
                </MuiLink>
                <Typography
                  variant="caption"
                  display="block"
                  color="text.secondary"
                >
                  {formatDate(comment.date_time)}
                </Typography>
                <Typography
                  sx={{
                    mt: 0.7,
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                  }}
                >
                  {comment.comment}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
        <Stack
          component="form"
          onSubmit={submit}
          direction="row"
          spacing={1}
          sx={{ mt: 3 }}
        >
          <TextField
            fullWidth
            size="small"
            label="Add a comment"
            disabled={busy}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={busy || !value.trim()}
          >
            Post
          </Button>
        </Stack>
        {error && <Alert severity="error">{error}</Alert>}
      </CardContent>
    </Card>
  );
}

export default function UserPhotos({ advanced }) {
  const { userId, photoId } = useParams();
  const navigate = useNavigate();
  const userState = useUsers();
  const photosState = useModel(`/photosOfUser/${encodeURIComponent(userId)}`);
  const photos = photosState.data;
  const index =
    photoId && photos ? photos.findIndex((photo) => photo._id === photoId) : 0;
  // Keep the selected photo in the URL so back/forward navigation works.
  useEffect(() => {
    if (advanced && !photoId && photos?.length)
      navigate(`/photos/${userId}/${photos[0]._id}`, { replace: true });
  }, [advanced, photoId, photos, userId, navigate]);
  // Startup remains in standard mode. A bookmarked photo is scrolled into view;
  // enabling Advanced Features then opens the stepper at that same photo.
  useEffect(() => {
    if (!advanced && photoId && photos)
      document
        .getElementById(`photo-${photoId}`)
        ?.scrollIntoView({ block: "start" });
  }, [advanced, photoId, photos, userState.loading]);
  if (userState.loading || photosState.loading) return <LoadState loading />;
  if (userState.error || photosState.error)
    return <LoadState error={userState.error || photosState.error} />;
  const user = userState.data.find((u) => u._id === userId);
  if (photoId && index < 0)
    return (
      <Alert severity="warning">
        Photo not found for this user.{" "}
        <MuiLink component={Link} to={`/photos/${userId}`}>
          View all photos
        </MuiLink>
      </Alert>
    );
  const visible = advanced ? photos.slice(index, index + 1) : photos;
  return (
    <>
      <Typography className="eyebrow">COMMUNITY / PHOTO JOURNAL</Typography>
      <Box className="photos-heading">
        <Box>
          <Typography variant="h4">Photos of {fullName(user)}</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {photos.length} moments shared
          </Typography>
        </Box>
        <Button component={Link} to={`/users/${userId}`} variant="outlined">
          View profile
        </Button>
      </Box>
      {advanced && photos.length > 0 && (
        <Stack
          className="stepper"
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Button
            disabled={index === 0}
            onClick={() =>
              navigate(`/photos/${userId}/${photos[index - 1]._id}`)
            }
          >
            ← Previous
          </Button>
          <Typography aria-live="polite">
            Photo {index + 1} of {photos.length}
          </Typography>
          <Button
            disabled={index === photos.length - 1}
            onClick={() =>
              navigate(`/photos/${userId}/${photos[index + 1]._id}`)
            }
          >
            Next →
          </Button>
        </Stack>
      )}
      {!photos.length && (
        <Alert severity="info">This user has not shared any photos yet.</Alert>
      )}
      <Stack spacing={4}>
        {visible.map((photo) => (
          <PhotoCard key={photo._id} photo={photo} user={user} />
        ))}
      </Stack>
    </>
  );
}
