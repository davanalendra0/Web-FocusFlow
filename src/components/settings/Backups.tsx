import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import {
  listBackups,
  restoreBackup,
  type Snapshot,
} from "../../features/backup/backup.service";
import { useTabOwner } from "../../lib/tabLock";
import { confirmDialog } from "../feedback/dialogs";

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function Backups() {
  const [list, setList] = useState<Snapshot[]>([]);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [restoringId, setRestoringId] = useState<string>();
  const owner = useTabOwner();

  useEffect(() => {
    const sub = liveQuery(listBackups).subscribe({
      next: setList,
      error: () => setMessage("Backups could not be read."),
    });
    return () => sub.unsubscribe();
  }, []);

  const restore = async (snapshot: Snapshot) => {
    if (restoringId) return;

    const ok = await confirmDialog(
      "Restore this backup?",
      `This replaces your current data with the backup from ${when(snapshot.createdAt)}. This cannot be undone.`,
      "Restore"
    );
    if (!ok) return;

    setRestoringId(snapshot.id);
    try {
      await restoreBackup(snapshot);
      setOpen(false);
      setMessage("Backup restored.");
    } catch {
      setMessage(
        "The backup could not be restored. Your current data is unchanged."
      );
    } finally {
      setRestoringId(undefined);
    }
  };

  return (
    <section>
      <h2 className="font-bold">Backups</h2>
      <p className="mt-2 text-muted">
        {list.length
          ? `${list.length} stored, latest ${when(list[0].createdAt)}`
          : "No backups yet."}
      </p>
      <button
        disabled={!owner || !list.length || Boolean(restoringId)}
        onClick={() => setOpen((prev) => !prev)}
        className="mt-2 min-h-11 rounded-full border border-border px-5 disabled:opacity-50"
      >
        Restore
      </button>
      {open && (
        <ul className="mt-2">
          {list.map((b) => (
            <li key={b.id}>
              <button
                disabled={!owner || Boolean(restoringId)}
                className="min-h-11 underline disabled:opacity-50"
                onClick={() => void restore(b)}
              >
                {restoringId === b.id
                  ? `Restoring ${when(b.createdAt)}...`
                  : when(b.createdAt)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2">
        {message}
      </p>
    </section>
  );
}