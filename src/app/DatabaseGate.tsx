import { useEffect, useState, type ReactNode } from "react";
import { db } from "../data/db";

export default function DatabaseGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    db.open().then(
      () => setStatus("ready"),
      (error: unknown) => {
        console.error(error);
        setStatus("error");
      }
    );
  }, []);

  if (status === "ready") return <>{children}</>;

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      className="flex min-h-screen flex-col items-center justify-center gap-2 px-5 text-center"
    >
      {status === "loading" ? (
        <p>Loading your data…</p>
      ) : (
        <>
          <h1 className="font-display text-[22px] font-extrabold">
            Your data could not be opened
          </h1>
          <p className="max-w-md text-muted">
            Browser storage may be blocked or full. Allow storage or leave private
            browsing, then reload the page. Your data has not been reset.
          </p>
        </>
      )}
    </div>
  );
}