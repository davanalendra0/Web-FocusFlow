export type DialogRequest =
  | {
      kind: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      done: (ok: boolean) => void;
    }
  | {
      kind: "prompt";
      title: string;
      label: string;
      initial: string;
      submit: (value: string) => Promise<string | void>;
      done: () => void;
    };

type DialogHostHandler = (request: DialogRequest | undefined) => void;

let show: DialogHostHandler | undefined;

export const attachHost = (fn: DialogHostHandler | undefined) => {
  show = fn;
};

export const confirmDialog = (
  title: string,
  message: string,
  confirmLabel = "Confirm"
) =>
  new Promise<boolean>((resolve) => {
    if (show) {
      show({ kind: "confirm", title, message, confirmLabel, done: resolve });
    } else {
      resolve(false);
    }
  });

/** `submit` returns an error message to keep the dialog open, or nothing to close it. */
export const promptDialog = (
  title: string,
  label: string,
  initial: string,
  submit: (value: string) => Promise<string | void>
) =>
  new Promise<void>((resolve) => {
    if (show) {
      show({ kind: "prompt", title, label, initial, submit, done: resolve });
    } else {
      resolve();
    }
  });