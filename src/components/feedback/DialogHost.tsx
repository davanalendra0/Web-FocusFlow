import { useEffect, useRef, useState, type FormEvent } from "react";
import { attachHost, type DialogRequest } from "./dialogs";

const button = "min-h-11 rounded-full px-5 font-bold";

export default function DialogHost() {
  const [request, setRequest] = useState<DialogRequest>();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    attachHost((next) => {
      setValue(next?.kind === "prompt" ? next.initial : "");
      setError("");
      setSubmitting(false);
      setRequest(next);
    });
    return () => attachHost(undefined);
  }, []);

  useEffect(() => {
    if (request && !dialog.current?.open) {
      dialog.current?.showModal();
    }
  }, [request]);

  if (!request) return null;

  const close = (ok: boolean) => {
    if (request.kind === "confirm") {
      request.done(ok);
    } else {
      request.done();
    }
    if (dialog.current?.open) {
      dialog.current.close();
    }
    setSubmitting(false);
    setRequest(undefined);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (request.kind === "confirm") {
      close(true);
      return;
    }

    setSubmitting(true);
    try {
      const problem = await request.submit(value);
      if (problem) {
        setError(problem);
        setSubmitting(false);
        return;
      }
      close(true);
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
      className="w-[calc(100%-40px)] max-w-sm rounded-2xl bg-surface p-5 text-text backdrop:bg-black/60"
    >
      <form onSubmit={(e) => void submit(e)}>
        <h2 id="dialog-title" className="font-display text-lg font-extrabold">
          {request.title}
        </h2>
        {request.kind === "confirm" ? (
          <p className="mt-2 text-muted">{request.message}</p>
        ) : (
          <label className="mt-3 block">
            {request.label}
            <input
              autoFocus
              value={value}
              disabled={submitting}
              onChange={(e) => setValue(e.target.value)}
              aria-describedby="dialog-error"
              className="mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3"
            />
          </label>
        )}
        <p id="dialog-error" role="alert" className="mt-2">
          {error}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => close(false)}
            className={`${button} border border-border disabled:opacity-50`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`${button} bg-focus text-bg disabled:opacity-50`}
            autoFocus={request.kind === "confirm"}
          >
            {request.kind === "confirm"
              ? request.confirmLabel
              : submitting
                ? "Saving..."
                : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}