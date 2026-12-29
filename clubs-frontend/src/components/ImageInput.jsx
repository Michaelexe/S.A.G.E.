import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";

export default function ImageInput({ id, label, hint, saved, file, onFile, wide }) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the preview URL must be made and released together
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [file]);
  const shown = preview || saved;

  return (
    <div className="field">
      <span className="label">{label}</span>
      <label className={`image-input${wide ? " wide" : ""}`} htmlFor={id}>
        {shown ? (
          <img src={shown} alt="" />
        ) : (
          <span className="image-empty">
            <ImagePlus size={24} aria-hidden="true" />
          </span>
        )}
        <span>
          <strong>{shown ? "Change picture" : "Choose a picture"}</strong>
          <span className="hint">{hint}</span>
        </span>
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={label}
          onChange={(e) => onFile(e.target.files[0] || null)}
        />
      </label>
    </div>
  );
}
