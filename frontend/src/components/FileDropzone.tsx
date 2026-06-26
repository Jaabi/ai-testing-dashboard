import { useCallback, useState } from "react";

type Props = {
  onUpload: (file: File) => Promise<void>;
};

export function FileDropzone({ onUpload }: Props) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setUploading(true);
      try {
        await onUpload(file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onUpload],
  );

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) {
          void handleFile(file);
        }
      }}
      className={`rounded-2xl border-2 border-dashed p-10 text-center transition ${
        dragging ? "border-cyan-400 bg-cyan-500/10" : "border-slate-700 bg-slate-900"
      }`}
    >
      <p className="text-lg font-medium">Drag & drop JUnit XML or JSON test results</p>
      <p className="mt-2 text-sm text-slate-400">Max 10MB. Supported: .xml, .json</p>
      <label className="mt-6 inline-block cursor-pointer rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400">
        Choose file
        <input
          type="file"
          accept=".xml,.json,application/json,text/xml"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleFile(file);
            }
          }}
        />
      </label>
      {uploading && <p className="mt-4 text-sm text-cyan-300">Uploading and indexing failures...</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
    </div>
  );
}
