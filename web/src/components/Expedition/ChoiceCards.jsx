import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function ChoiceCards({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="gamePicker">
      <legend>{legend}</legend>
      <div>
        {options.map(({ id, content }) => (
          <label key={id}>
            <input
              type="radio"
              name={name}
              value={id}
              checked={id === value}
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
