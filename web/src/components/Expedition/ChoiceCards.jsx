import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function ChoiceCards({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="gamePicker">
      <legend>{legend}</legend>
      <div>
        {options.map(({ id, content, disabled = false }) => (
          <label key={id}>
            <input
              type="radio"
              name={name}
              value={id}
              checked={id === value}
              disabled={disabled}
              onChange={() => onChange(id)}
            />
            {content}
            <ExpeditionIcon name="check" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
