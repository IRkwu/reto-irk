export default function OptionGroup({ label, className = "tabs", options, value, onChange }) {
  return (
    <div className={className} role="group" aria-label={label}>
      {options.map(({ id, content, ...attributes }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          {...attributes}
        >
          {content}
        </button>
      ))}
    </div>
  );
}
