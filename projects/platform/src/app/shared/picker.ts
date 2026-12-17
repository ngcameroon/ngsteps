import { Component, booleanAttribute, input, model } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';

export interface PickerOption {
  readonly value: string;
  readonly label: string;
}

/** A labelled dropdown: Spartan's Select with the parts that every one of ours needs. */
@Component({
  selector: 'app-picker',
  imports: [HlmLabel, HlmSelectImports],
  template: `
    <label hlmLabel [for]="id" [class]="labelHidden() ? 'sr-only' : 'mb-2'">{{ label() }}</label>
    <hlm-select
      [value]="value()"
      [disabled]="disabled() || readonly()"
      [itemToString]="toLabel"
      (valueChange)="value.set($event ?? '')"
    >
      <hlm-select-trigger [buttonId]="id" [size]="size()" [class]="triggerClass()">
        <!-- Spartan treats an empty value as nothing chosen. Here it is an option like the others. -->
        <hlm-select-value [placeholder]="toLabel('')" />
      </hlm-select-trigger>
      <hlm-select-content *hlmSelectPortal>
        <hlm-select-group>
          @for (option of options(); track option.value) {
            <hlm-select-item [value]="option.value">{{ option.label }}</hlm-select-item>
          }
        </hlm-select-group>
      </hlm-select-content>
    </hlm-select>
  `,
})
export class Picker implements FormValueControl<string> {
  private static count = 0;

  readonly label = input.required<string>();
  readonly labelHidden = input(false, { transform: booleanAttribute });
  readonly options = input.required<readonly PickerOption[]>();
  readonly value = model('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly size = input<'default' | 'sm'>('default');
  readonly triggerClass = input('w-44');

  protected readonly id = `picker-${++Picker.count}`;
  protected readonly toLabel = (value: string) =>
    this.options().find((option) => option.value === value)?.label ?? value;
}
