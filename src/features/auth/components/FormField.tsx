import { ComponentProps, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';

type FormFieldProps = ComponentProps<typeof InputGroupInput> & {
  name: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  action?: ReactNode;
};

export function FormField({ label, icon: Icon, error, action, ...props }: FormFieldProps) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={props.name}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput id={props.name} aria-invalid={!!error} {...props} />
        <InputGroupAddon>
          <Icon aria-hidden />
        </InputGroupAddon>
        {action && <InputGroupAddon align="inline-end">{action}</InputGroupAddon>}
      </InputGroup>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}