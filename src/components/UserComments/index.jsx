import {
  Alert,
  Box,
  Card,
  CardActionArea,
  Stack,
  Typography,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import useModel from "../../lib/useModel";
import { fullName, formatDate } from "../../lib/format";
import LoadState from "../LoadState";
export default function UserComments() {
  const { userId } = useParams();
  const state = useModel(`/commentsOfUser/${encodeURIComponent(userId)}`);
  if (state.loading || state.error) return <LoadState {...state} />;
  const { user, comments } = state.data;
  return (
    <>
      <Typography className="eyebrow">COMMUNITY / COMMENTS</Typography>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Comments by {fullName(user)}
      </Typography>
      {!comments.length && (
        <Alert severity="info">
          This user has not written any comments yet.
        </Alert>
      )}
      <Stack spacing={2}>
        {comments.map((c) => (
          <Card key={c._id} variant="outlined">
            <CardActionArea
              component={Link}
              to={`/photos/${c.photo.user_id}/${c.photo._id}`}
              sx={{ display: "flex", alignItems: "flex-start", gap: 2, p: 2 }}
            >
              <Box
                component="img"
                src={`/images/${encodeURIComponent(c.photo.file_name)}`}
                alt={`Photo commented on by ${fullName(user)}`}
                sx={{
                  width: 100,
                  height: 80,
                  objectFit: "cover",
                  borderRadius: 1,
                  flexShrink: 0,
                }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                  {c.comment}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatDate(c.date_time)}
                </Typography>
                <Typography variant="body2" color="primary" sx={{ mt: 1 }}>
                  View photo and all comments →
                </Typography>
              </Box>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </>
  );
}
