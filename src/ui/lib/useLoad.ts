import { useCallback, useEffect, useState } from "react";

/** Load something when a screen opens, and again when asked to. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();

  const reload = useCallback(
    () =>
      load().then(
        (loaded) => {
          setData(loaded);
          setError(undefined);
        },
        (problem: Error) => setError(problem.message),
      ),
    [load],
  );
  useEffect(() => void reload(), [reload]);

  return { data, error, reload, setData };
}
