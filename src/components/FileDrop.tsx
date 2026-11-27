import { ChangeEvent, DragEvent, useState } from "react";

interface FileDropProps {
  label: string;
  onFile: (file: File) => void;
}

// A file picker that also accepts a file dropped onto it.
export default function FileDrop({ label, onFile }: FileDropProps) {
  const [dragging, setDragging] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // Allow choosing the same file again.
    if (file) onFile(file);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <label
      className={`file-drop${dragging ? " dragging" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept=".json,application/json"
        onChange={handleChange}
      />
      <span className="button primary">{label}</span>
      <span className="muted">or drop a game file here</span>
    </label>
  );
}
