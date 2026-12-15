import { useEffect, useState } from "react";
import fetchModel from "./fetchModelData";

export default function useModel(url, version = 0) {
  const [state, setState] = useState({
    url: null,
    data: null,
    error: "",
    loading: true,
  });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setState({ url, data: null, error: "", loading: true });
    fetchModel(url, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted)
          setState({ url, data, error: "", loading: false });
      },
      (error) => {
        if (!controller.signal.aborted)
          setState({ url, data: null, error: error.message, loading: false });
      },
    );
    return () => controller.abort();
  }, [url, version]);
  // Prevent one frame of the previous user's data when the route changes.
  if (state.url !== url)
    return { data: null, error: "", loading: Boolean(url) };
  return state;
}
