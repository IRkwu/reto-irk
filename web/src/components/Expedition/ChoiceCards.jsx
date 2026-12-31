import ChoiceCard from "./ChoiceCard.jsx";

export default function ChoiceCards({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="gamePicker">
      <legend>{legend}</legend>
      <div>
        {options.map(({ id, content }) => (
          <ChoiceCard
            key={id}
            name={name}
            value={id}
            checked={id === value}
            onChange={() => onChange(id)}
          >
            {content}
          </ChoiceCard>
        ))}
      </div>
    </fieldset>
  );
}
