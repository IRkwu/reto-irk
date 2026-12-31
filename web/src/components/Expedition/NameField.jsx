import { NAME_LIMIT } from "../../utils/listing.js";

export default function NameField({ label, value, placeholder, onChange }) {
  return (
    <label>
      {label}
      <input
        name="name"
        required
        maxLength={NAME_LIMIT}
        pattern=".*\S.*"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
