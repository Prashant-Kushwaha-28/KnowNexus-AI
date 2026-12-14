import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

export function useLoad(url) {
  const [data, setData] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const response = await api.get(url);
      setData(response.data.data || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load data");
    }
  }, [url]);

  useEffect(() => {
    reload();
  }, [reload]);

  return [data, reload, error];
}
