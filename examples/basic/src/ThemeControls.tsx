import {
  Field,
  PALETTES,
  SegmentedControl,
  Select,
  useTheme,
  type Palette,
  type ThemeMode,
} from "@tolerl1/tideline";

const PALETTE_NAMES: Record<Palette, string> = {
  "olympic-coast": "Olympic Coast",
  "puget-sound": "Puget Sound",
};

const MODES: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "Device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Picks the palette and mode, saved on this device. */
export function ThemeControls() {
  const [choice, setChoice] = useTheme();
  return (
    <div className="example-theme">
      <Field label="Palette">
        <Select
          value={choice.palette}
          onChange={(event) => {
            const palette = PALETTES.find((name) => name === event.target.value);
            if (palette !== undefined) {
              setChoice({ ...choice, palette });
            }
          }}
        >
          {PALETTES.map((palette) => (
            <option key={palette} value={palette}>
              {PALETTE_NAMES[palette]}
            </option>
          ))}
        </Select>
      </Field>
      <SegmentedControl
        legend="Mode"
        options={MODES}
        value={choice.mode}
        onChange={(value) => {
          const mode = MODES.find((option) => option.value === value)?.value;
          if (mode !== undefined) {
            setChoice({ ...choice, mode });
          }
        }}
      />
    </div>
  );
}
