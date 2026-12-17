import {
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBold,
  lucideCode,
  lucideFileCode2,
  lucideHeading1,
  lucideHeading2,
  lucideImage,
  lucideItalic,
  lucideLightbulb,
  lucideLink,
  lucideList,
  lucideListOrdered,
  lucideRedo2,
  lucideSquareTerminal,
  lucideTriangleAlert,
  lucideUndo2,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { Editor } from '@tiptap/core';
import { extensions } from './extensions';
import { readMarkdown, writeMarkdown } from './markdown';

interface Tool {
  readonly icon: string;
  readonly label: string;
  /** Shown with the label. */
  readonly keys?: string;
  readonly run: (editor: Editor) => void;
  /** Whether it applies to the selected text. Not for things that are done once, like undo. */
  readonly active?: (editor: Editor) => boolean;
  readonly disabled?: (editor: Editor) => boolean;
}

interface Panel {
  readonly kind: 'link' | 'image';
  readonly url: string;
  /** The description of an image. */
  readonly text: string;
}

/**
 * Writes Markdown without seeing it. Text that the visual editor cannot show is edited as
 * Markdown instead, so nothing is ever lost.
 */
@Component({
  selector: 'app-rich-text',
  imports: [HlmButton, HlmInput, HlmLabel, HlmTooltip, NgIcon],
  providers: [
    provideIcons({
      lucideBold,
      lucideCode,
      lucideFileCode2,
      lucideHeading1,
      lucideHeading2,
      lucideImage,
      lucideItalic,
      lucideLightbulb,
      lucideLink,
      lucideList,
      lucideListOrdered,
      lucideRedo2,
      lucideSquareTerminal,
      lucideTriangleAlert,
      lucideUndo2,
    }),
  ],
  templateUrl: './rich-text.html',
  styleUrl: './rich-text.css',
  // Tiptap makes its own elements, which scoped styles would not reach.
  encapsulation: ViewEncapsulation.None,
})
export class RichText implements FormValueControl<string> {
  /** Markdown. */
  readonly value = model('');
  readonly readonly = input(false);
  readonly label = input.required<string>();
  readonly placeholder = input('');

  protected readonly mode = signal<'visual' | 'markdown'>('visual');
  protected readonly notice = signal('');
  protected readonly panel = signal<Panel | undefined>(undefined);
  protected readonly panelProblem = signal('');

  protected readonly toolGroups: readonly (readonly Tool[])[] = [
    [
      {
        icon: 'lucideUndo2',
        label: 'Undo',
        keys: 'Ctrl+Z',
        run: (editor) => editor.chain().focus().undo().run(),
        disabled: (editor) => !editor.can().undo(),
      },
      {
        icon: 'lucideRedo2',
        label: 'Redo',
        keys: 'Ctrl+Shift+Z',
        run: (editor) => editor.chain().focus().redo().run(),
        disabled: (editor) => !editor.can().redo(),
      },
    ],
    [
      this.heading(3, 'lucideHeading1', 'Heading'),
      this.heading(4, 'lucideHeading2', 'Small heading'),
    ],
    [
      {
        icon: 'lucideBold',
        label: 'Bold',
        keys: 'Ctrl+B',
        run: (editor) => editor.chain().focus().toggleBold().run(),
        active: (editor) => editor.isActive('bold'),
      },
      {
        icon: 'lucideItalic',
        label: 'Italic',
        keys: 'Ctrl+I',
        run: (editor) => editor.chain().focus().toggleItalic().run(),
        active: (editor) => editor.isActive('italic'),
      },
      {
        icon: 'lucideCode',
        label: 'Code in a sentence',
        keys: 'Ctrl+E',
        run: (editor) => editor.chain().focus().toggleCode().run(),
        active: (editor) => editor.isActive('code'),
      },
      {
        icon: 'lucideLink',
        label: 'Link',
        run: (editor) =>
          this.openPanel({
            kind: 'link',
            url: editor.getAttributes('link')['href'] ?? '',
            text: '',
          }),
        active: (editor) => editor.isActive('link'),
      },
    ],
    [
      {
        icon: 'lucideList',
        label: 'List',
        run: (editor) => editor.chain().focus().toggleBulletList().run(),
        active: (editor) => editor.isActive('bulletList'),
      },
      {
        icon: 'lucideListOrdered',
        label: 'Numbered list',
        run: (editor) => editor.chain().focus().toggleOrderedList().run(),
        active: (editor) => editor.isActive('orderedList'),
      },
    ],
    [
      this.code(false, 'lucideFileCode2', 'Code block'),
      this.code(true, 'lucideSquareTerminal', 'Terminal command'),
      this.callout('positive', 'lucideLightbulb', 'Tip'),
      this.callout('negative', 'lucideTriangleAlert', 'Warning'),
      {
        icon: 'lucideImage',
        label: 'Image',
        run: (editor) => {
          const { src, alt } = editor.getAttributes('image');
          this.openPanel({ kind: 'image', url: src ?? '', text: alt ?? '' });
        },
        active: (editor) => editor.isActive('image'),
      },
    ],
  ];

  private readonly editor = signal<Editor | undefined>(undefined);
  /** Goes up whenever the text or the selection changes, to bring the buttons up to date. */
  private readonly changes = signal(0);
  protected readonly tools = computed(() => {
    this.changes();
    const editor = this.editor();
    return this.toolGroups.map((group) =>
      group.map((tool) => ({
        ...tool,
        pressed: (editor && tool.active?.(editor)) ?? null,
        unavailable: !editor || !!tool.disabled?.(editor),
      })),
    );
  });

  /** What we last wrote ourselves. A different value comes from outside. */
  private written?: string;

  private readonly injector = inject(Injector);
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly url = viewChild<ElementRef<HTMLInputElement>>('url');
  private readonly description = viewChild<ElementRef<HTMLInputElement>>('description');

  constructor() {
    const environment = inject(EnvironmentInjector);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const editor = new Editor({
        element: this.surface().nativeElement,
        extensions: extensions(environment, this.placeholder()),
        editorProps: {
          attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': this.label() },
        },
        onUpdate: () => {
          if (this.mode() === 'visual') this.write(writeMarkdown(editor.getJSON()));
        },
        onTransaction: () => this.changes.update((n) => n + 1),
      });
      this.editor.set(editor);
      destroyRef.onDestroy(() => editor.destroy());
    });

    effect(() => {
      const editor = this.editor();
      const value = this.value();
      if (editor && value !== this.written) {
        this.written = value;
        this.mode.set(this.show(value) ? 'visual' : 'markdown');
      }
    });
    effect(() => this.editor()?.setEditable(!this.readonly(), false));
  }

  /** From the Markdown field. */
  protected write(markdown: string): void {
    this.written = markdown;
    this.value.set(markdown);
  }

  protected run(tool: Tool): void {
    const editor = this.editor();
    if (editor) tool.run(editor);
  }

  protected switchMode(): void {
    this.panel.set(undefined);
    this.notice.set('');
    if (this.mode() === 'visual') {
      this.mode.set('markdown');
    } else if (this.show(this.value())) {
      this.mode.set('visual');
    } else {
      this.notice.set(
        'This step has something that only Markdown can show, such as a table or a question.',
      );
    }
  }

  protected applyPanel(): void {
    const url = this.url()?.nativeElement.value ?? '';
    const text = this.description()?.nativeElement.value ?? '';
    const editor = this.editor();
    const panel = this.panel();
    const address = toAddress(url);
    if (!editor || !panel) return;
    if (!address) {
      this.panelProblem.set('Type a full web address, such as https://angular.dev.');
      return;
    }
    const chain = editor.chain().focus();
    if (panel.kind === 'image') {
      const { title } = editor.getAttributes('image');
      chain.setImage({ src: address, alt: text.trim(), title }).run();
    } else if (editor.state.selection.empty && !editor.isActive('link')) {
      const marks = [{ type: 'link', attrs: { href: address } }];
      chain.insertContent({ type: 'text', text: url.trim(), marks }).run();
    } else {
      chain.extendMarkRange('link').setLink({ href: address }).run();
    }
    this.panel.set(undefined);
  }

  protected removeLink(): void {
    this.editor()?.chain().focus().extendMarkRange('link').unsetLink().run();
    this.panel.set(undefined);
  }

  protected closePanel(): void {
    this.panel.set(undefined);
    this.editor()?.commands.focus();
  }

  private openPanel(panel: Panel): void {
    this.panelProblem.set('');
    this.panel.set(panel);
    afterNextRender(() => this.url()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Puts Markdown in the visual editor. False when it cannot show it. */
  private show(markdown: string): boolean {
    const doc = readMarkdown(markdown);
    if (!doc) return false;
    this.editor()?.commands.setContent(doc, { emitUpdate: false });
    return true;
  }

  private heading(level: 3 | 4, icon: string, label: string): Tool {
    return {
      icon,
      label,
      run: (editor) => editor.chain().focus().toggleHeading({ level }).run(),
      active: (editor) => editor.isActive('heading', { level }),
    };
  }

  private code(terminal: boolean, icon: string, label: string): Tool {
    const active = (editor: Editor) =>
      editor.isActive('codeBlock') &&
      (editor.getAttributes('codeBlock')['language'] === 'console') === terminal;
    const settings = { language: terminal ? 'console' : 'ts' };
    return {
      icon,
      label,
      active,
      run: (editor) => {
        const chain = editor.chain().focus();
        if (active(editor)) chain.clearNodes().run();
        else if (editor.isActive('codeBlock')) chain.updateAttributes('codeBlock', settings).run();
        else chain.clearNodes().setCodeBlock(settings).run();
      },
    };
  }

  private callout(kind: 'positive' | 'negative', icon: string, label: string): Tool {
    const active = (editor: Editor) => editor.isActive('callout', { kind });
    return {
      icon,
      label,
      active,
      run: (editor) => {
        const chain = editor.chain().focus();
        if (active(editor)) chain.lift('callout').run();
        else if (editor.isActive('callout')) chain.updateAttributes('callout', { kind }).run();
        else chain.clearNodes().wrapIn('callout', { kind }).run();
      },
    };
  }
}

/** A complete web address, or undefined. `angular.dev` is completed. */
function toAddress(text: string): string | undefined {
  const trimmed = text.trim();
  const address = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(address)) return undefined;
  const { protocol, hostname } = new URL(address);
  const isWeb = ['https:', 'http:'].includes(protocol) && hostname.includes('.');
  return isWeb || protocol === 'mailto:' ? address : undefined;
}
