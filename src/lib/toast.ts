import { sileo, type SileoOptions } from "sileo";

export type ToastOptions = {
  description?: SileoOptions["description"];
  duration?: number | null;
  action?: { label: string; onClick: () => void };
  /** Applied to the title/description (e.g. `font-mono` for stderr lines). */
  className?: string;
};

const DEFAULT_DURATION = 4500;

function mapOptions(message: string, opts?: ToastOptions): SileoOptions {
  const styles: NonNullable<SileoOptions["styles"]> = {};
  if (opts?.className?.includes("font-mono")) {
    styles.title = "font-mono text-sm tracking-normal normal-case";
    styles.description = "font-mono text-xs tracking-normal normal-case text-muted-foreground";
  }

  return {
    title: message,
    description: opts?.description,
    duration: opts?.duration ?? DEFAULT_DURATION,
    button: opts?.action
      ? { title: opts.action.label, onClick: opts.action.onClick }
      : undefined,
    roundness: 10,
    ...(Object.keys(styles).length ? { styles } : {}),
  };
}

function toast(message: string, opts?: ToastOptions): string {
  if (opts?.action) return sileo.action(mapOptions(message, opts));
  return sileo.info(mapOptions(message, opts));
}

toast.success = (message: string, opts?: ToastOptions) =>
  sileo.success(mapOptions(message, opts));

toast.error = (message: string, opts?: ToastOptions) =>
  sileo.error(mapOptions(message, opts));

toast.info = (message: string, opts?: ToastOptions) =>
  sileo.info(mapOptions(message, opts));

toast.warning = (message: string, opts?: ToastOptions) =>
  sileo.warning(mapOptions(message, opts));

/** Neutral toast — action button upgrades to the action variant. */
toast.message = (message: string, opts?: ToastOptions) => {
  if (opts?.action) return sileo.action(mapOptions(message, opts));
  return sileo.info(mapOptions(message, opts));
};

export { toast };
