import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** Single-choice pill selector. Clicking the selected option keeps it selected. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        const match = options.find((option) => option === next);
        if (match) onChange(match);
      }}
      className="flex-wrap justify-start gap-2"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className="h-9 rounded-full border px-4 text-sm font-medium capitalize text-muted-foreground hover:bg-accent hover:text-accent-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
          {option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
