import { useEffect, useState, type ReactNode } from "react";
import { db } from "../data/db";

type GateStatus = "loading" | "ready" | "error";

interface DatabaseGateProps {
  children: ReactNode;
}

export default function DatabaseGate({ children }: DatabaseGateProps) {
  const [status, setStatus] = useState<GateStatus>("loading");

  useEffect(() => {
    let cancelled = false;

    db.open().then(
      () => {
        if (!cancelled) setStatus("ready");
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setStatus("error");
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "ready") return <>{children}</>;

  const isError = status === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex min-h-screen flex-col items-center justify-center gap-2 px-5 text-center"
    >
      {isError ? (
        <>
          <h1 className="font-display text-[22px] font-extrabold">
            Your data could not be opened
          </h1>
          <p className="max-w-md text-muted">
            Browser storage may be blocked or full. Allow storage or leave
            private browsing, then reload the page. Your data has not been
            reset.
          </p>
        </>
      ) : (
        <p>Loading your data…</p>
      )}
    </div>
  );
}