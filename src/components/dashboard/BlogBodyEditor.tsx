import React, { useRef, useState } from 'react';
import {
  Bold, Heading2, Heading3, Italic, Link as LinkIcon, List, ListOrdered, Pilcrow, Quote, RemoveFormatting, Underline,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Editable } from '@/components/ui/Editable';
import { Input } from '@/components/ui/input';
import { normalizeBlogLink } from '@/lib/blogPost';
import { cn } from '@/lib/utils';
import { sanitizeBlogHTML } from '@/utils/sanitize';

interface ToolbarAction {
  label: string;
  icon: LucideIcon;
  command: string;
  value?: string;
}

const ACTIONS: ToolbarAction[] = [
  { label: 'Paragraph', icon: Pilcrow, command: 'formatBlock', value: 'p' },
  { label: 'Heading 2', icon: Heading2, command: 'formatBlock', value: 'h2' },
  { label: 'Heading 3', icon: Heading3, command: 'formatBlock', value: 'h3' },
  { label: 'Bold', icon: Bold, command: 'bold' },
  { label: 'Italic', icon: Italic, command: 'italic' },
  { label: 'Underline', icon: Underline, command: 'underline' },
  { label: 'Bulleted list', icon: List, command: 'insertUnorderedList' },
  { label: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList' },
  { label: 'Quote', icon: Quote, command: 'formatBlock', value: 'blockquote' },
  { label: 'Clear formatting', icon: RemoveFormatting, command: 'removeFormat' },
];

const toolbarButtonClass =
  'inline-flex h-8 w-8 items-center justify-center rounded text-[#1b1b1d] transition-colors hover:bg-[#eae7e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 disabled:opacity-50';

const run = (command: string, value?: string) => {
  // Tags (<b>, <i>) rather than inline styles, matching what the publish step keeps.
  document.execCommand('styleWithCSS', false, 'false');
  document.execCommand(command, false, value);
};

interface BlogBodyEditorProps {
  /** Sanitised HTML. */
  value: string;
  /** Called when the editor loses focus. The HTML is raw: sanitise it before sending. */
  onChange: (html: string) => void;
  labelId: string;
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
}

export function BlogBodyEditor({ value, onChange, labelId, describedBy, invalid, disabled }: BlogBodyEditorProps) {
  const editorRef = useRef<HTMLElement>(null);
  const linkRangeRef = useRef<Range | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');

  const applyAction = ({ command, value: commandValue }: ToolbarAction) => {
    const editor = editorRef.current;
    if (!editor) return;
    if (!editor.contains(document.activeElement)) editor.focus();
    run(command, commandValue);
  };

  const openLink = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    linkRangeRef.current = editor && range && editor.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
    setLinkInput('');
    setLinkError('');
    setLinkOpen(true);
  };

  const closeLink = () => {
    setLinkOpen(false);
    linkRangeRef.current = null;
  };

  const applyLink = () => {
    const href = normalizeBlogLink(linkInput);
    if (!href) {
      setLinkError('Enter a web address, an email link (mailto:) or a page path such as /about.');
      return;
    }
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (selection && linkRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(linkRangeRef.current);
    }
    if (selection && !selection.isCollapsed) {
      run('createLink', href);
    } else {
      const anchor = document.createElement('a');
      anchor.setAttribute('href', href);
      anchor.textContent = href;
      run('insertHTML', anchor.outerHTML);
    }
    closeLink();
  };

  const handleFocus = () => {
    document.execCommand('defaultParagraphSeparator', false, 'p');
    if (editorRef.current && !editorRef.current.innerHTML) run('formatBlock', 'p');
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLElement>) => {
    const html = event.clipboardData.getData('text/html');
    if (!html) return;
    event.preventDefault();
    run('insertHTML', sanitizeBlogHTML(html));
  };

  return (
    <div className={cn('overflow-hidden rounded-lg border bg-white', invalid ? 'border-[#ba1a1a]' : 'border-[#c6c6cd]')}>
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap gap-1 border-b border-[#eae7e9] bg-[#f6f3f5] p-1.5">
        {ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            title={action.label}
            aria-label={action.label}
            disabled={disabled}
            className={toolbarButtonClass}
            // Keeps the text selection while the button is pressed.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyAction(action)}
          >
            <action.icon className="h-4 w-4" />
          </button>
        ))}
        <button
          type="button"
          title="Link"
          aria-label="Link"
          aria-expanded={linkOpen}
          disabled={disabled}
          className={toolbarButtonClass}
          onMouseDown={(event) => event.preventDefault()}
          onClick={openLink}
        >
          <LinkIcon className="h-4 w-4" />
        </button>
      </div>

      {linkOpen && (
        <div className="border-b border-[#eae7e9] p-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              autoFocus
              aria-label="Link address"
              aria-invalid={Boolean(linkError)}
              placeholder="https://example.com"
              value={linkInput}
              onChange={(event) => setLinkInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyLink();
                } else if (event.key === 'Escape') {
                  closeLink();
                }
              }}
              className="h-9"
            />
            <Button type="button" size="sm" onClick={applyLink}>Add link</Button>
            <Button type="button" size="sm" variant="outline" onClick={closeLink}>Cancel</Button>
          </div>
          {linkError && <p role="alert" className="mt-1 text-xs text-[#ba1a1a]">{linkError}</p>}
        </div>
      )}

      <Editable
        ref={editorRef}
        as="div"
        value={value}
        onSave={onChange}
        isEditing={!disabled}
        role="textbox"
        aria-multiline
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        onFocus={handleFocus}
        onPaste={handlePaste}
        className={cn(
          'min-h-[260px] max-h-[60vh] overflow-y-auto break-words p-4 text-base leading-relaxed text-[#1b1b1d]',
          '[&_p]:mb-3 [&_h1]:mb-3 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-semibold',
          '[&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6',
          '[&_blockquote]:mb-3 [&_blockquote]:border-l-4 [&_blockquote]:border-[#c6c6cd] [&_blockquote]:pl-4 [&_a]:text-blue-700 [&_a]:underline [&_img]:max-w-full',
        )}
      />
    </div>
  );
}
