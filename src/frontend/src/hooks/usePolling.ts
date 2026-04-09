import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export interface PollingResult<T> {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  lastRefreshed: Date | null;
  refetch: () => void;
}

export function usePolling<T>(
  queryKey: string[],
  queryFn: () => Promise<T>,
  intervalMs = 30_000,
): PollingResult<T> {
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const result = useQuery<T>({
    queryKey,
    queryFn: async () => {
      const data = await queryFn();
      setLastRefreshed(new Date());
      return data;
    },
    refetchInterval: intervalMs,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (result.data !== undefined && lastRefreshed === null) {
      setLastRefreshed(new Date());
    }
  }, [result.data, lastRefreshed]);

  return {
    data: result.data,
    isLoading: result.isLoading,
    isError: result.isError,
    error: result.error,
    lastRefreshed,
    refetch: () => {
      void result.refetch();
    },
  };
}
