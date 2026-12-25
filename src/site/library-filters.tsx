import { Chip } from "./chip.tsx";
import { ACTIVITIES, ACTIVITY_HINT } from "./model/activity.ts";
import type { FilterOptions, Filters } from "./model/select.ts";

type Value = Pick<Filters, "activity" | "platform" | "ios">;

interface Props {
  options: FilterOptions;
  value: Value;
  onChange: (change: Partial<Value>) => void;
}

/** State, platform and minimum iOS. They narrow the chosen category further. */
export function LibraryFilters({ options, value, onChange }: Props) {
  return (
    <div className="chips narrow">
      <div className="chips" role="group" aria-label="State">
        {ACTIVITIES.map((activity) => (
          <Chip
            key={activity}
            className={`dot ${activity.toLowerCase()}`}
            hint={ACTIVITY_HINT[activity]}
            on={activity === value.activity}
            onClick={() => onChange({ activity: activity === value.activity ? null : activity })}
          >
            {activity}
          </Chip>
        ))}
      </div>
      <Picker
        label="Platform"
        any="Any platform"
        options={options.platforms.map((name) => ({ value: name, text: name }))}
        value={value.platform}
        onChange={(platform) => onChange({ platform })}
      />
      <Picker
        label="Minimum iOS"
        any="Any minimum iOS"
        options={options.iosVersions.map((version, index) => ({
          value: version,
          // Nothing is lower than the first one.
          text: index === 0 ? `iOS ${version}` : `iOS ${version} or lower`,
        }))}
        value={value.ios}
        onChange={(ios) => onChange({ ios })}
      />
    </div>
  );
}

interface PickerProps {
  label: string;
  /** Text of the option that turns the filter off. */
  any: string;
  options: { value: string; text: string }[];
  value: string | null;
  onChange: (value: string | null) => void;
}

function Picker({ label, any, options, value, onChange }: PickerProps) {
  return (
    <select
      className={value === null ? "chip pick" : "chip pick on"}
      aria-label={label}
      // Without it some browsers restore the old choice after a reload, but not the cards.
      autoComplete="off"
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value || null)}
    >
      <option value="">{any}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.text}
        </option>
      ))}
    </select>
  );
}
