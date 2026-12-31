import OptionGroup from "../../components/Expedition/OptionGroup.jsx";

export default function ObsChoice({ label, options, value, isIdle = false, onChange }) {
  return (
    <div className={isIdle ? "obsReveal isIdle" : "obsReveal"} inert={isIdle}>
      <div className="obsOption">
        <span>{label}</span>
        <OptionGroup label={label} options={options} value={value} onChange={onChange} />
      </div>
    </div>
  );
}
