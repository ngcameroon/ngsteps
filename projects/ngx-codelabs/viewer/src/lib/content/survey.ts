import { Component, input } from '@angular/core';
import type { SurveyNode } from '@ngx-codelabs/core';

/** Survey questions as radio groups. Answers are not stored or reported yet. */
@Component({
  selector: 'cl-survey',
  template: `
    @for (group of node().groups; track $index; let g = $index) {
      <fieldset>
        <legend>{{ group.name }}</legend>
        @for (option of group.options; track $index) {
          <label>
            <input type="radio" [name]="node().id + '-' + g" [value]="option" />
            {{ option }}
          </label>
        }
      </fieldset>
    }
  `,
  styles: `
    :host {
      display: block;
      margin-block: 1rem;
    }
    fieldset {
      margin: 0 0 1rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--_border);
      border-radius: 0.5rem;
    }
    legend {
      padding-inline: 0.25rem;
      font-weight: 600;
    }
    label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding-block: 0.25rem;
    }
    input {
      accent-color: var(--_primary);
    }
  `,
})
export class Survey {
  readonly node = input.required<SurveyNode>();
}
