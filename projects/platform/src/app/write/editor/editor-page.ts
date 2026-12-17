import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, form, maxLength, readonly } from '@angular/forms/signals';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDown, lucideArrowUp, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { Catalogue } from '../../catalogue/catalogue';
import { LEVELS, LEVEL_LABELS } from '../../catalogue/codelab-summary';
import { NotFound } from '../../not-found';
import { Picker } from '../../shared/picker';
import { SITE_NAME } from '../../site';
import {
  MAX_TOPICS,
  TOPICS,
  emptyContent,
  findCommented,
  findProblems,
  type DraftContent,
  type DraftStatus,
  type DraftStep,
  type ReviewComment,
} from '../drafts/draft';
import { Drafts } from '../drafts/drafts';
import { ImportButton, type MarkdownFile } from '../import/import-button';
import { importMarkdown } from '../import/import-markdown';
import { Autosave } from './autosave';
import { DraftPreview } from './draft-preview';
import { RichText } from './rich-text/rich-text';

const DETAILS = -1;

interface ImportNotice {
  readonly name: string;
  readonly notes: readonly string[];
  readonly previous?: DraftContent;
}

@Component({
  selector: 'app-editor-page',
  imports: [
    DraftPreview,
    FormField,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmTextarea,
    ImportButton,
    NgIcon,
    NotFound,
    Picker,
    RichText,
    RouterLink,
  ],
  providers: [provideIcons({ lucideArrowDown, lucideArrowUp, lucidePlus, lucideTrash2 })],
  templateUrl: './editor-page.html',
  host: { '(window:beforeunload)': 'onUnload($event)' },
})
export class EditorPage {
  readonly id = input.required<string>();

  private readonly store = inject(Drafts);
  private readonly catalogue = inject(Catalogue);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  protected readonly DETAILS = DETAILS;
  protected readonly topics = TOPICS;
  protected readonly maxTopics = MAX_TOPICS;
  protected readonly levels = LEVELS.map((value) => ({ value, label: LEVEL_LABELS[value] }));
  protected readonly versions = [
    ...['22', '21', '20', '19'].map((value) => ({ value, label: value })),
    { value: '', label: 'No Angular code' },
  ];

  protected readonly draft = resource({
    params: () => this.id(),
    loader: ({ params: id }) => this.store.load(id),
  });
  protected readonly status = signal<DraftStatus>('draft');
  protected readonly locked = computed(() => this.status() !== 'draft');

  protected readonly publishedAs = signal<string | undefined>(undefined);
  private readonly received = signal<readonly ReviewComment[]>([]);
  protected readonly showComments = signal(true);
  protected readonly comments = computed(() =>
    this.received().map((comment) => {
      const at = findCommented(comment, this.content().steps);
      const title = comment.title.trim() || 'Untitled step';
      const name = at === undefined ? title : at < 0 ? 'Details' : `Step ${at + 1}: ${title}`;
      return { at, name, text: comment.text };
    }),
  );

  protected readonly content = signal<DraftContent>(emptyContent());
  protected readonly form = form(this.content, (path) => {
    readonly(path, () => this.locked());
    maxLength(path.title, 100);
    maxLength(path.summary, 200);
  });
  protected readonly saving = new Autosave(this.content, (content) =>
    this.store.save(this.id(), content),
  );

  protected readonly selected = signal(DETAILS);
  protected readonly stepForm = computed(() => this.form.steps[this.selected()]);
  protected readonly showPreview = signal(false);
  protected readonly previewed = signal<DraftContent>(emptyContent());

  protected readonly removed = signal<{ step: DraftStep; index: number } | undefined>(undefined);
  protected readonly imported = signal<ImportNotice | undefined>(
    this.router.currentNavigation()?.extras.info as ImportNotice | undefined,
  );
  protected readonly confirmingDelete = signal(false);
  protected readonly confirmingUnpublish = signal(false);
  protected readonly problem = signal('');
  protected readonly busy = signal(false);
  protected readonly triedToSend = signal(false);
  protected readonly todo = computed(() =>
    this.triedToSend() ? findProblems(this.content()) : [],
  );

  private readonly stepTitle = viewChild<ElementRef<HTMLInputElement>>('stepTitle');

  constructor() {
    const pageTitle = inject(Title);
    effect(() => {
      const draft = this.draft.hasValue() ? this.draft.value() : undefined;
      if (!draft) return;
      const { title, summary, level, topics, angularVersion, steps } = draft;
      const content = { title, summary, level, topics, angularVersion, steps };
      this.saving.start(content);
      this.status.set(draft.status);
      this.publishedAs.set(draft.publishedAs);
      this.received.set(draft.comments);
      this.content.set(content);
      this.previewed.set(content);
    });
    effect((onCleanup) => {
      const content = this.content();
      const timer = setTimeout(() => this.previewed.set(content), 250);
      onCleanup(() => clearTimeout(timer));
    });
    effect(() =>
      pageTitle.setTitle(`${this.content().title.trim() || 'Untitled codelab'} | ${SITE_NAME}`),
    );
  }

  async canLeave(): Promise<boolean> {
    return (
      (await this.saving.flush()) ||
      confirm('Your last changes are not saved. Leave this page and lose them?')
    );
  }

  protected onUnload(event: Event): void {
    if (this.saving.state() !== 'saved') event.preventDefault();
  }

  protected select(step: number): void {
    this.selected.set(step);
    this.removed.set(undefined);
  }

  protected addStep(): void {
    this.changeSteps((steps) => [...steps, { title: '', minutes: 5, body: '' }]);
    this.select(this.content().steps.length - 1);
    this.showPreview.set(false);
    afterNextRender(() => this.stepTitle()?.nativeElement.focus(), { injector: this.injector });
  }

  protected importFile({ name, text }: MarkdownFile): void {
    const previous = this.content();
    this.problem.set('');
    try {
      const { content, notes } = importMarkdown(text, name, previous);
      this.content.set(content);
      this.select(DETAILS);
      this.imported.set({ name, notes, previous });
    } catch (error) {
      this.problem.set((error as Error).message);
    }
  }

  protected undoImport(previous: DraftContent): void {
    this.content.set(previous);
    this.select(DETAILS);
    this.imported.set(undefined);
  }

  protected moveStep(by: -1 | 1): void {
    const from = this.selected();
    const to = from + by;
    this.changeSteps((steps) => {
      const moved = [...steps];
      [moved[from], moved[to]] = [moved[to], moved[from]];
      return moved;
    });
    this.select(to);
  }

  protected removeStep(): void {
    const index = this.selected();
    const step = this.content().steps[index];
    this.selected.set(index - 1);
    this.changeSteps((steps) => steps.filter((_, i) => i !== index));
    this.removed.set({ step, index });
  }

  protected undoRemove(): void {
    const removed = this.removed();
    if (!removed) return;
    const { step, index } = removed;
    this.changeSteps((steps) => [...steps.slice(0, index), step, ...steps.slice(index)]);
    this.select(index);
  }

  protected toggleTopic(topic: string): void {
    this.content.update((content) => ({
      ...content,
      topics: content.topics.includes(topic)
        ? content.topics.filter((other) => other !== topic)
        : [...content.topics, topic],
    }));
  }

  protected async send(): Promise<void> {
    this.triedToSend.set(true);
    if (this.todo().length === 0) await this.changeStatus('review');
  }

  protected async deleteDraft(): Promise<void> {
    this.busy.set(true);
    this.problem.set('');
    try {
      await this.saving.flush();
      await this.store.remove(this.id());
      await this.router.navigateByUrl('/write');
    } catch {
      this.problem.set('The codelab could not be deleted. Try again in a moment.');
      this.busy.set(false);
    }
  }

  protected async unpublish(): Promise<void> {
    const address = this.publishedAs();
    if (!address) return;
    await this.change('draft', () => this.store.unpublish(this.id(), address));
    this.confirmingUnpublish.set(false);
    this.catalogue.reload();
  }

  protected async changeStatus(status: DraftStatus): Promise<void> {
    await this.change(status, () => this.store.setStatus(this.id(), status));
  }

  private async change(status: DraftStatus, store: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.problem.set('');
    try {
      if (!(await this.saving.flush())) throw new Error('not saved');
      await store();
      this.status.set(status);
      if (status === 'draft') {
        // A reviewer may have answered while this page was open.
        const now = await this.store.load(this.id());
        this.publishedAs.set(now?.publishedAs);
        this.received.set(now?.comments ?? []);
      }
      this.triedToSend.set(false);
      // Undoing would change a codelab that is now locked.
      this.removed.set(undefined);
      this.imported.set(undefined);
    } catch {
      this.problem.set('That did not work. Check your connection, then try again.');
    } finally {
      this.busy.set(false);
    }
  }

  private changeSteps(change: (steps: DraftStep[]) => DraftStep[]): void {
    this.content.update((content) => ({ ...content, steps: change(content.steps) }));
  }
}
