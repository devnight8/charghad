'use client';

import React, { useEffect, useRef } from 'react';
import sanitizeHtml from 'sanitize-html';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Palette,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';

interface ProductRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  allowSpecsShortcode?: boolean;
  placeholder?: string;
  minHeightClass?: string;
}

const toolbarButtonClass =
  'inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2 text-stone-600 transition hover:border-[var(--brand-primary)] hover:bg-pink-50 hover:text-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-primary)]';

const textColors = ['#292524', '#e4097f', '#dc2626', '#2563eb', '#15803d', '#d97706'];
const highlightColors = ['#fce7f3', '#fef08a', '#dcfce7', '#dbeafe', '#ffedd5', '#ffffff'];
const allowedTags = new Set([
  'A',
  'B',
  'BLOCKQUOTE',
  'BR',
  'EM',
  'H2',
  'H3',
  'I',
  'LI',
  'OL',
  'P',
  'S',
  'SPAN',
  'STRONG',
  'U',
  'UL',
]);

function sanitizePastedHtml(html: string) {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const output = document.createElement('div');
  const appendSafeNode = (node: Node, parent: ParentNode) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.appendChild(document.createTextNode(node.textContent || ''));
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'SVG'].includes(node.tagName)) return;

    const safeElement = allowedTags.has(node.tagName)
      ? document.createElement(node.tagName.toLowerCase())
      : null;
    if (!safeElement) {
      node.childNodes.forEach((child) => appendSafeNode(child, parent));
      return;
    }

    if (node.tagName === 'A') {
      const href = node.getAttribute('href')?.trim() || '';
      if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href)) {
        safeElement.setAttribute('href', href);
      }
    }

    const safeStyles: string[] = [];
    const color = node.style.color;
    const backgroundColor = node.style.backgroundColor;
    const textAlign = node.style.textAlign;
    const fontWeight = node.style.fontWeight;
    const fontStyle = node.style.fontStyle;
    const textDecoration = node.style.textDecorationLine || node.style.textDecoration;
    if (color && CSS.supports('color', color)) safeStyles.push(`color:${color}`);
    if (backgroundColor && CSS.supports('background-color', backgroundColor)) {
      safeStyles.push(`background-color:${backgroundColor}`);
    }
    if (['left', 'right', 'center', 'justify'].includes(textAlign)) {
      safeStyles.push(`text-align:${textAlign}`);
    }
    if (['bold', '600', '700', '800', '900'].includes(fontWeight)) {
      safeStyles.push(`font-weight:${fontWeight}`);
    }
    if (fontStyle === 'italic') safeStyles.push('font-style:italic');
    if (textDecoration.includes('underline')) safeStyles.push('text-decoration:underline');
    if (textDecoration.includes('line-through')) safeStyles.push('text-decoration:line-through');
    if (safeStyles.length) safeElement.setAttribute('style', safeStyles.join(';'));

    node.childNodes.forEach((child) => appendSafeNode(child, safeElement));
    parent.appendChild(safeElement);
  };

  parsed.body.childNodes.forEach((node) => appendSafeNode(node, output));
  return output.innerHTML;
}

export function ProductRichTextEditor({
  value,
  onChange,
  allowSpecsShortcode = false,
  placeholder = 'توضیحات محصول را اینجا بنویسید...',
  minHeightClass = 'min-h-64',
}: ProductRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const clean = sanitizeHtml(value || '', {
      allowedTags: [
        'p', 'br', 'hr', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's',
        'span', 'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'table', 'thead',
        'tbody', 'tr', 'th', 'td',
      ],
      allowedAttributes: {
        a: ['href', 'title', 'target', 'rel'],
        img: ['src', 'alt', 'title', 'width', 'height'],
        '*': ['style'],
        th: ['colspan', 'rowspan'],
        td: ['colspan', 'rowspan'],
      },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
      allowedStyles: {
        '*': {
          color: [/^#[0-9a-f]{3,8}$/i, /^rgb\(/i, /^rgba\(/i],
          'background-color': [/^#[0-9a-f]{3,8}$/i, /^rgb\(/i, /^rgba\(/i],
          'text-align': [/^(left|right|center|justify)$/i],
          'font-weight': [/^(bold|[4-9]00)$/i],
          'font-style': [/^italic$/i],
          'text-decoration': [/^(underline|line-through)$/i],
        },
      },
    });
    if (editor.innerHTML !== clean) editor.innerHTML = clean;
  }, [value]);

  const saveSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (
      editor &&
      selection?.rangeCount &&
      editor.contains(selection.anchorNode) &&
      editor.contains(selection.focusNode)
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    const range = savedRangeRef.current;
    if (!editor || !selection) return;

    editor.focus();
    if (range && editor.contains(range.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };

  const runCommand = (command: string, commandValue?: string) => {
    restoreSelection();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      saveSelection();
    }
  };

  const insertLink = () => {
    restoreSelection();
    const href = window.prompt('آدرس پیوند را وارد کنید:');
    if (!href) return;
    const normalizedHref = href.trim();
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(normalizedHref)) {
      window.alert('آدرس پیوند باید با http، https، mailto، tel، / یا # شروع شود.');
      return;
    }
    runCommand('createLink', normalizedHref);
  };

  const applyColor = (command: 'foreColor' | 'hiliteColor', color: string) => {
    runCommand(command, color);
  };

  const renderColorPicker = (
    label: string,
    Icon: typeof Palette,
    command: 'foreColor' | 'hiliteColor',
    colors: string[],
  ) => (
    <details className="relative shrink-0">
      <summary
        className={`${toolbarButtonClass} list-none [&::-webkit-details-marker]:hidden`}
        title={label}
        aria-label={label}
      >
        <Icon className="h-4 w-4" />
      </summary>
      <div className="absolute top-11 left-0 z-30 grid w-36 grid-cols-3 gap-2 rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg sm:right-0 sm:left-auto">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            title={color}
            aria-label={`${label} ${color}`}
            onMouseDown={(event) => {
              saveSelection();
              event.preventDefault();
            }}
            onClick={(event) => {
              applyColor(command, color);
              event.currentTarget.closest('details')?.removeAttribute('open');
            }}
            className="h-8 w-8 rounded-lg border border-stone-200 transition hover:scale-110"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </details>
  );

  const button = (
    label: string,
    Icon: typeof Bold,
    action: () => void,
  ) => (
    <button
      key={label}
      type="button"
      className={toolbarButtonClass}
      title={label}
      aria-label={label}
      onMouseDown={(event) => {
        saveSelection();
        event.preventDefault();
      }}
      onClick={action}
    >
      <Icon className="h-4 w-4" />
    </button>
  );

  const divider = <span className="mx-0.5 hidden h-6 shrink-0 border-l border-stone-200 sm:inline-block" aria-hidden="true" />;
  const wordCount = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="overflow-visible rounded-xl border border-stone-200 bg-white focus-within:border-[var(--brand-primary)]">
      <div
        role="toolbar"
        aria-label="قالب‌بندی توضیحات محصول"
        className="relative z-10 flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-t-xl border-b border-stone-200 bg-stone-50 p-2 sm:flex-wrap sm:overflow-visible"
      >
        {button('بازگشت', Undo2, () => runCommand('undo'))}
        {button('انجام دوباره', Redo2, () => runCommand('redo'))}
        {divider}
        {button('متن پررنگ', Bold, () => runCommand('bold'))}
        {button('متن مورب', Italic, () => runCommand('italic'))}
        {button('زیرخط‌دار', Underline, () => runCommand('underline'))}
        {button('خط‌خورده', Strikethrough, () => runCommand('strikeThrough'))}
        {renderColorPicker('رنگ متن', Palette, 'foreColor', textColors)}
        {renderColorPicker('رنگ پس‌زمینه متن', Highlighter, 'hiliteColor', highlightColors)}
        {divider}
        {button('چینش راست', AlignRight, () => runCommand('justifyRight'))}
        {button('چینش وسط', AlignCenter, () => runCommand('justifyCenter'))}
        {button('چینش چپ', AlignLeft, () => runCommand('justifyLeft'))}
        {button('چینش دوطرفه', AlignJustify, () => runCommand('justifyFull'))}
        {divider}
        <button
          type="button"
          className={`${toolbarButtonClass} px-2.5 text-xs font-bold`}
          title="پاراگراف معمولی"
          aria-label="پاراگراف معمولی"
          onMouseDown={(event) => {
            saveSelection();
            event.preventDefault();
          }}
          onClick={() => runCommand('formatBlock', 'p')}
        >
          پاراگراف
        </button>
        {button('تیتر ۲', Heading2, () => runCommand('formatBlock', 'h2'))}
        {button('تیتر ۳', Heading3, () => runCommand('formatBlock', 'h3'))}
        {button('فهرست شماره‌دار', ListOrdered, () => runCommand('insertOrderedList'))}
        {button('فهرست نشانه‌دار', List, () => runCommand('insertUnorderedList'))}
        {button('نقل‌قول', Quote, () => runCommand('formatBlock', 'blockquote'))}
        {button('افزودن جداکننده', Minus, () => runCommand('insertHorizontalRule'))}
        {button('افزودن پیوند', Link2, insertLink)}
        {button('حذف پیوند', Unlink, () => runCommand('unlink'))}
        {button('پاک‌کردن قالب‌بندی', RemoveFormatting, () => runCommand('removeFormat'))}
        {allowSpecsShortcode && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              restoreSelection();
              document.execCommand('insertHTML', false, '<p>[جدول-مشخصات]</p>');
              if (editorRef.current) {
                onChange(editorRef.current.innerHTML);
                saveSelection();
              }
            }}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-pink-200 bg-pink-50 px-2.5 text-xs font-bold text-[var(--brand-primary-hover)] transition hover:border-[var(--brand-primary)] hover:bg-pink-100"
            title="درج جایگاه جدول مشخصات محصول در همین نقطه از متن"
          >
            <Table2 className="h-4 w-4" />
            <span>درج جدول مشخصات</span>
          </button>
        )}
      </div>
      <div className="relative">
        {!value && (
          <div className="pointer-events-none absolute top-3 right-4 text-sm leading-8 text-stone-400">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label="توضیحات کامل محصول"
          aria-multiline="true"
          dir="rtl"
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onInput={(event) => {
            saveSelection();
            onChange(event.currentTarget.innerHTML);
          }}
          onPaste={(event) => {
            event.preventDefault();
            const html = event.clipboardData.getData('text/html');
            const text = event.clipboardData.getData('text/plain');
            if (html) {
              document.execCommand('insertHTML', false, sanitizePastedHtml(html));
            } else {
              document.execCommand('insertText', false, text);
            }
            if (editorRef.current) {
              onChange(editorRef.current.innerHTML);
              saveSelection();
            }
          }}
          className={`${minHeightClass} overflow-x-auto rounded-b-xl px-4 py-3 text-sm leading-8 text-stone-800 outline-none [&_a]:text-[var(--brand-primary-hover)] [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-r-4 [&_blockquote]:border-[var(--brand-primary)] [&_blockquote]:bg-pink-50 [&_blockquote]:px-4 [&_blockquote]:py-2 [&_h2]:my-3 [&_h2]:text-xl [&_h2]:font-black [&_h3]:my-2 [&_h3]:text-lg [&_h3]:font-extrabold [&_hr]:my-4 [&_hr]:border-stone-200 [&_li]:mr-5 [&_ol]:list-decimal [&_p]:my-2 [&_table]:my-3 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:rounded-lg [&_table]:border [&_table]:border-stone-200 [&_td]:border-b [&_td]:border-stone-100 [&_td]:px-3 [&_td]:py-2 [&_td]:text-right [&_th]:border-b [&_th]:border-stone-200 [&_th]:bg-stone-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-right [&_th]:font-bold [&_ul]:list-disc`}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 px-3 py-1.5 text-[10px] text-stone-400">
        <span>متن و قالب‌بندی پایه هنگام چسباندن از Word حفظ می‌شود؛ محتوای ناامن حذف خواهد شد.</span>
        <span className="shrink-0">{wordCount.toLocaleString('fa-IR')} کلمه</span>
      </div>
    </div>
  );
}
