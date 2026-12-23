import {
  Button,
  Card,
  Checkbox,
  Field,
  FieldGroup,
  FieldSeparator,
  FieldSet,
  Input,
  InputButton,
  PALETTES,
  RadioGroup,
  SegmentedControl,
  Select,
  Switch,
  useTheme,
  type Palette,
  type ThemeMode,
} from "@tolerl1/tideline";
import { useRef, useState, type FormEvent, type RefObject } from "react";
import type { Shell } from "../App";

const PALETTE_NAMES: Record<Palette, string> = {
  "olympic-coast": "Olympic Coast",
  "puget-sound": "Puget Sound",
};

const MODES: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "Device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** A loose check, as a form would make before the server's own. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Profile {
  name: string;
  email: string;
  weekly: boolean;
  weekStart: string;
  reminders: boolean;
}

/** What's wrong with a profile, by field. */
function problems(profile: Profile): Partial<Record<"name" | "email", string>> {
  return {
    ...(profile.name.trim() === "" ? { name: "Enter a name." } : {}),
    ...(profile.email.trim() === ""
      ? { email: "Enter an email address." }
      : EMAIL.test(profile.email.trim())
        ? {}
        : { email: "Enter an email address like name@example.com." }),
  };
}

/** The profile form: checked when it's saved, with each problem shown at its field. */
function ProfileForm({ shell }: { shell: Shell }) {
  const [profile, setProfile] = useState<Profile>({
    name: "Sam Rivers",
    email: "sam@example.com",
    weekly: true,
    weekStart: "monday",
    reminders: false,
  });
  const [errors, setErrors] = useState<ReturnType<typeof problems>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const change = (next: Partial<Profile>): void => setProfile({ ...profile, ...next });

  const save = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const found = problems(profile);
    setErrors(found);
    // Focus goes to the first field with a problem, so its message is read out.
    if (found.name !== undefined) {
      nameRef.current?.focus();
    } else if (found.email !== undefined) {
      emailRef.current?.focus();
    } else {
      shell.notify({ text: "Settings saved." });
    }
  };

  return (
    <form noValidate onSubmit={save}>
      <FieldGroup>
        <FieldSet legend="Profile">
          <p className="example-required">* Required</p>
          <FieldGroup columns={[1, 1]}>
            <Field label="Display name" required error={errors.name}>
              <Input
                ref={nameRef}
                name="name"
                autoComplete="name"
                value={profile.name}
                onChange={(event) => change({ name: event.target.value })}
              />
            </Field>
            <Field label="Email" required error={errors.email} hint="For the weekly summary.">
              <Input
                ref={emailRef}
                name="email"
                type="email"
                autoComplete="email"
                value={profile.email}
                onChange={(event) => change({ email: event.target.value })}
                end={
                  profile.email === "" ? undefined : (
                    <InputButton
                      icon="close"
                      label="Clear email"
                      onClick={() => {
                        change({ email: "" });
                        emailRef.current?.focus();
                      }}
                    />
                  )
                }
              />
            </Field>
          </FieldGroup>
        </FieldSet>
        <FieldSeparator />
        <FieldSet legend="Notifications">
          <Checkbox
            label="Email me a weekly summary"
            checked={profile.weekly}
            onChange={(event) => change({ weekly: event.target.checked })}
          />
          <Checkbox
            label="Daily reminders"
            hint="A note each morning with what's due that day."
            checked={profile.reminders}
            onChange={(event) => change({ reminders: event.target.checked })}
          />
          <RadioGroup
            legend="Weeks start on"
            options={[
              { value: "monday", label: "Monday" },
              { value: "sunday", label: "Sunday" },
            ]}
            value={profile.weekStart}
            onChange={(weekStart) => change({ weekStart })}
          />
        </FieldSet>
        <div>
          <Button type="submit" variant="accent">
            Save settings
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

/** Palette and mode, saved on this device as soon as they change. */
function Appearance() {
  const [choice, setChoice] = useTheme();
  return (
    <FieldGroup>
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
        className="example-fit"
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
    </FieldGroup>
  );
}

/** The settings: the person's profile, the look, and a switch to try the error states. */
export function Settings({
  shell,
  heading,
}: {
  shell: Shell;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section className="example-section example-narrow" aria-labelledby="settings-heading">
      <header className="example-header">
        <h1 id="settings-heading" ref={heading} tabIndex={-1}>
          Settings
        </h1>
      </header>
      {/* No title: the form's own legends are the headings, and the name is for screen readers. */}
      <Card aria-label="Account">
        <ProfileForm shell={shell} />
      </Card>
      <Card title="Appearance" headingLevel={2}>
        <Appearance />
      </Card>
      <Card title="Try the error states" headingLevel={2}>
        <Switch
          label="Make the next request fail"
          hint="The next load fails, then this turns off."
          checked={shell.failNext}
          onChange={(event) => shell.setFailNext(event.target.checked)}
        />
      </Card>
    </section>
  );
}
