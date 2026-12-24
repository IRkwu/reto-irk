import OptionGroup from "../../components/Expedition/OptionGroup.jsx";

export default function ObsChoice({ label, options, value, onChange }) {
  return (
    <div className="obsOption">
      <span>{label}</span>
      <OptionGroup label={label} options={options} value={value} onChange={onChange} />
    </div>
  );
}
