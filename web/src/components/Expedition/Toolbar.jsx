import Button from "./Button.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import SearchField from "./SearchField.jsx";

export default function Toolbar({
  title,
  filters,
  search,
  searchLabel,
  onSearch,
  createLabel,
  createDisabled = false,
  onCreate,
}) {
  return (
    <>
      <h1 className="screenTitle">{title}</h1>
      <div className="filters">
        <div className="filterGroup">{filters}</div>
        <div className="filterActions">
          <SearchField
            label={searchLabel}
            placeholder={`${searchLabel}…`}
            value={search}
            onChange={onSearch}
          />
          <Button
            variant="primary"
            title={createLabel}
            aria-label={createLabel}
            disabled={createDisabled}
            onClick={onCreate}
          >
            <ExpeditionIcon name="plus" />
            <span>{createLabel}</span>
          </Button>
        </div>
      </div>
    </>
  );
}
