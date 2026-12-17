import {
  ApplicationRef,
  createComponent,
  type ComponentRef,
  type EnvironmentInjector,
} from '@angular/core';
import { Node, mergeAttributes, type Extensions, type NodeViewRendererProps } from '@tiptap/core';
import { CodeBlock } from '@tiptap/extension-code-block';
import { Heading } from '@tiptap/extension-heading';
import { Image } from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { NodeView, ViewMutationRecord } from '@tiptap/pm/view';
import { StarterKit } from '@tiptap/starter-kit';
import { CodeBar, type CodeSettings } from './code-bar';

/** A tip or a warning: one or more paragraphs in a coloured box. */
const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'paragraph+',
  defining: true,
  addAttributes: () => ({
    kind: {
      default: 'positive',
      parseHTML: (element: HTMLElement) => element.getAttribute('data-kind'),
      renderHTML: ({ kind }: Record<string, unknown>) => ({ 'data-kind': kind }),
    },
  }),
  parseHTML: () => [{ tag: 'div[data-kind]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', { class: 'callout', ...HTMLAttributes }, 0],
});

/** The code with an Angular component above it for its language, file name and marked lines. */
class CodeBlockView implements NodeView {
  readonly dom: HTMLElement;
  readonly contentDOM: HTMLElement;
  private readonly bar: ComponentRef<CodeBar>;
  private readonly app: ApplicationRef;
  private readonly onUpdate = () => this.bar.setInput('locked', !this.props.editor.isEditable);

  constructor(
    private readonly props: NodeViewRendererProps,
    injector: EnvironmentInjector,
  ) {
    const { editor, getPos } = props;
    this.dom = document.createElement('div');
    this.dom.className = 'code-block';
    const pre = this.dom.appendChild(document.createElement('pre'));
    pre.spellcheck = false;
    this.contentDOM = pre.appendChild(document.createElement('code'));

    this.app = injector.get(ApplicationRef);
    this.bar = createComponent(CodeBar, { environmentInjector: injector });
    this.dom.prepend(this.bar.location.nativeElement);
    this.show(props.node);
    this.bar.instance.settingsChange.subscribe((settings) => {
      const position = getPos();
      if (position === undefined) return;
      editor.view.dispatch(editor.state.tr.setNodeMarkup(position, undefined, settings));
    });
    this.app.attachView(this.bar.hostView);
    editor.on('update', this.onUpdate);
  }

  update(node: ProseMirrorNode): boolean {
    if (node.type !== this.props.node.type) return false;
    this.show(node);
    return true;
  }

  /** Typing in the bar is not typing in the document. */
  stopEvent(event: Event): boolean {
    return this.isInBar(event.target);
  }

  ignoreMutation(mutation: ViewMutationRecord): boolean {
    return mutation.type !== 'selection' && this.isInBar(mutation.target);
  }

  destroy(): void {
    this.props.editor.off('update', this.onUpdate);
    this.app.detachView(this.bar.hostView);
    this.bar.destroy();
  }

  private show({ attrs }: ProseMirrorNode): void {
    const settings: CodeSettings = {
      language: attrs['language'] ?? '',
      filename: attrs['filename'],
      lines: attrs['lines'],
    };
    this.dom.classList.toggle('terminal', settings.language === 'console');
    this.bar.setInput('settings', settings);
    this.bar.setInput('locked', !this.props.editor.isEditable);
  }

  private isInBar(target: EventTarget | null): boolean {
    return this.bar.location.nativeElement.contains(target);
  }
}

/** Everything that the visual editor knows. `readMarkdown` has to leave the rest to Markdown. */
export function extensions(injector: EnvironmentInjector, placeholder: string): Extensions {
  const hidden = { rendered: false };
  return [
    StarterKit.configure({
      blockquote: false,
      codeBlock: false,
      horizontalRule: false,
      strike: false,
      underline: false,
      heading: false,
      link: { openOnClick: false, defaultProtocol: 'https' },
    }),
    Heading.extend({
      // The page has an h1 and no h2. This keeps the levels without a gap for screen readers.
      renderHTML({ node, HTMLAttributes }) {
        const { level } = node.attrs;
        return [`h${level}`, mergeAttributes(HTMLAttributes, { 'aria-level': level - 1 }), 0];
      },
      // ## would start a new step.
    }).configure({ levels: [3, 4] }),
    CodeBlock.extend({
      addAttributes() {
        return {
          ...this.parent?.(),
          filename: { default: '', ...hidden },
          lines: { default: '', ...hidden },
        };
      },
      addKeyboardShortcuts() {
        return {
          ...this.parent?.(),
          // Tab indents code, so there has to be another way out with the keyboard.
          Escape: ({ editor }) => editor.isActive('codeBlock') && editor.commands.blur(),
        };
      },
      addNodeView: () => (props) => new CodeBlockView(props, injector),
    }).configure({ enableTabIndentation: true, tabSize: 2 }),
    Callout,
    Image.configure({ inline: true }),
    Placeholder.configure({ placeholder }),
  ];
}
