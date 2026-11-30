import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent,
} from "react";
import { Close, Upload } from "./icons.js";
import {
  componentRoot,
  cx,
  FieldFeedback,
  focusAfterRemoval,
  useField,
} from "./internal.js";
import { Button, FieldLabel } from "./primitives.js";

/** Whether a file matches an `accept` list: extensions, MIME types and `type/*`. */
function accepted(file: File, accept?: string) {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((rule) =>
    rule.startsWith(".")
      ? name.endsWith(rule)
      : rule.endsWith("/*")
        ? type.startsWith(rule.slice(0, -1))
        : type === rule,
  );
}

/** A byte count as B, KB or MB (1024-based), e.g. "2.4 MB". */
function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

const same = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

const list = (names: string[]) =>
  names.length <= 2
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export function FileUpload({
  label,
  hint,
  error,
  id,
  className,
  name,
  accept,
  multiple = false,
  maxSize,
  required,
  disabled,
  files: controlled,
  onChange,
}: {
  label: string;
  /** Under the label, e.g. the accepted types and size limit. */
  hint?: string;
  /** Marks the field invalid; the message is announced when it appears. */
  error?: string;
  /** The file input's id. */
  id?: string;
  /** On the field's root element. */
  className?: string;
  /** Form field name; the input holds the chosen files, so a native form submits them. */
  name?: string;
  /** Accepted types, as on a file input: extensions (".pdf"), MIME types ("image/png") or "image/*". Dropped and chosen files are both checked. */
  accept?: string;
  /** Accept several files; new choices are added to the list. By default a new choice replaces the file. */
  multiple?: boolean;
  /** Largest accepted file in bytes; larger files are not added and the reason is shown. */
  maxSize?: number;
  required?: boolean;
  disabled?: boolean;
  /** The chosen files (controlled). */
  files?: File[];
  /** Called with the full list after files are added or removed. */
  onChange?: (files: File[]) => void;
}) {
  const { fieldId, messageId, describedBy } = useField({ id, hint, error });
  const input = useRef<HTMLInputElement>(null);
  const [internal, setInternal] = useState<File[]>([]);
  const files = controlled ?? internal;
  const [dragging, setDragging] = useState(false);
  // One status region, mounted from the start, so each change is announced.
  // `read` (additions and removals) is for screen readers only; `shown`
  // (rejections) is also visible, and the region shows only that part.
  const [status, setStatus] = useState({ read: "", shown: "" });

  // Keep the input's FileList in step with the list, so `required` and a
  // native form submission see the same files the user sees.
  const sync = (list: File[]) => {
    const field = input.current;
    if (!field) return;
    try {
      const transfer = new DataTransfer();
      for (const file of list) transfer.items.add(file);
      field.files = transfer.files;
    } catch {
      // DataTransfer is unavailable (some older engines); the list still works.
    }
  };
  useEffect(() => sync(files), [files]);

  const update = (next: File[]) => {
    if (controlled === undefined) setInternal(next);
    onChange?.(next);
  };

  const add = (incoming: File[]) => {
    const wrongType: string[] = [];
    const tooLarge: string[] = [];
    const fits = incoming.filter((file) => {
      if (!accepted(file, accept)) return !wrongType.push(file.name);
      if (maxSize !== undefined && file.size > maxSize)
        return !tooLarge.push(file.name);
      return true;
    });
    const chosen = multiple ? fits : fits.slice(0, 1);
    const next = multiple
      ? [
          ...files,
          ...chosen.filter((file) => !files.some((f) => same(f, file))),
        ]
      : chosen.length
        ? chosen
        : files;
    const problems = [
      wrongType.length &&
        `${list(wrongType)} ${wrongType.length > 1 ? "aren't" : "isn't"} an accepted file type.`,
      tooLarge.length &&
        `${list(tooLarge)} ${tooLarge.length > 1 ? "are" : "is"} larger than ${formatSize(maxSize ?? 0)}.`,
    ].filter(Boolean);
    const added = chosen.length
      ? `Added ${list(chosen.map((file) => file.name))}.`
      : "";
    setStatus({ read: added, shown: problems.join(" ") });
    // Nothing added: drop the rejected picks from the input.
    if (next !== files) update(next);
    else sync(files);
  };

  const remove = (file: File, button: HTMLElement) => {
    // With no file left, focus returns to the input rather than the page.
    if (files.length === 1) setTimeout(() => input.current?.focus());
    else focusAfterRemoval(button);
    setStatus({ read: `Removed ${file.name}.`, shown: "" });
    update(files.filter((f) => f !== file));
  };

  const drop = {
    onDragEnter: (e: DragEvent) => {
      if (disabled || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setDragging(true);
    },
    onDragOver: (e: DragEvent) => {
      if (disabled || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null))
        setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      setDragging(false);
      if (disabled) return;
      e.preventDefault();
      add([...e.dataTransfer.files]);
    },
  };

  return (
    <div
      className={cx("m-field m-file-upload", className)}
      {...componentRoot("FileUpload")}
    >
      <FieldLabel htmlFor={fieldId} label={label} required={required} />
      <div
        className="m-file-upload-zone"
        data-dragging={dragging || undefined}
        data-disabled={disabled || undefined}
        data-invalid={error ? true : undefined}
        onClick={(e: MouseEvent) => {
          if (!disabled && e.target !== input.current) input.current?.click();
        }}
        {...drop}
      >
        <Upload />
        <span className="m-file-upload-prompt">
          <span className="m-button m-button-secondary" aria-hidden="true">
            {multiple ? "Choose files" : "Choose file"}
          </span>
          <span>or drag and drop</span>
        </span>
        <input
          ref={input}
          id={fieldId}
          className="m-sr-only"
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const picked = [...(e.target.files ?? [])];
            // Some browsers clear the input when the picker is cancelled;
            // keep the list and put its files back.
            if (picked.length) add(picked);
            else sync(files);
          }}
        />
      </div>
      <FieldFeedback id={messageId} hint={hint} error={error} />
      <p className={status.shown ? "m-error" : "m-sr-only"} role="status">
        {status.shown ? (
          <>
            {status.read && (
              <span className="m-sr-only">{`${status.read} `}</span>
            )}
            {status.shown}
          </>
        ) : (
          status.read
        )}
      </p>
      {files.length > 0 && (
        <ul
          className="m-file-upload-list"
          aria-label={`Chosen files for ${label}`}
        >
          {files.map((file) => (
            <li key={`${file.name}:${file.size}:${file.lastModified}`}>
              <span className="m-file-upload-name" title={file.name}>
                {file.name}
              </span>
              <span className="m-file-upload-size">
                {formatSize(file.size)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                icon={<Close />}
                disabled={disabled}
                onClick={(e) => remove(file, e.currentTarget)}
              >
                {`Remove ${file.name}`}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
