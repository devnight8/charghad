'use client';

import React, { useEffect, useRef } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Underline,
} from 'lucide-react';

interface ProductRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const toolbarButtonClass =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-stone-200 bg-white px-2 text-stone-600 transition hover:border-[#e4097f] hover:bg-pink-50 hover:text-[#e4097f]';

export function ProductRichTextEditor({ value, onChange }: ProductRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && editor.innerHTML !== value) editor.innerHTML = value;
  }, [value]);

  const runCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const insertLink = () => {
    const href = window.prompt('آدرس پیوند را وارد کنید:');
    if (!href) return;
    const normalizedHref = href.trim();
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(normalizedHref)) {
      window.alert('آدرس پیوند باید با http، https، mailto، tel، / یا # شروع شود.');
      return;
    }
    runCommand('createLink', normalizedHref);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-[#e4097f]">
      <div
        role="toolbar"
        aria-label="قالب‌بندی توضیحات محصول"
        className="flex flex-wrap items-center gap-1.5 border-b border-stone-200 bg-stone-50 p-2"
      >
        <button type="button" className={toolbarButtonClass} title="متن پررنگ" aria-label="متن پررنگ" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('bold')}>
          <Bold className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="متن مورب" aria-label="متن مورب" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('italic')}>
          <Italic className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="زیرخط‌دار" aria-label="زیرخط‌دار" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('underline')}>
          <Underline className="h-4 w-4" />
        </button>
        <span className="mx-1 h-5 border-l border-stone-200" />
        <button type="button" className={toolbarButtonClass} title="تیتر بزرگ" aria-label="تیتر بزرگ" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('formatBlock', 'h2')}>
          <Heading2 className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="تیتر کوچک" aria-label="تیتر کوچک" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('formatBlock', 'h3')}>
          <Heading3 className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="پاراگراف معمولی" aria-label="پاراگراف معمولی" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('formatBlock', 'p')}>
          <span className="text-xs font-black">پاراگراف</span>
        </button>
        <span className="mx-1 h-5 border-l border-stone-200" />
        <button type="button" className={toolbarButtonClass} title="فهرست نشانه‌دار" aria-label="فهرست نشانه‌دار" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('insertUnorderedList')}>
          <List className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="فهرست شماره‌دار" aria-label="فهرست شماره‌دار" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('insertOrderedList')}>
          <ListOrdered className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="نقل‌قول" aria-label="نقل‌قول" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('formatBlock', 'blockquote')}>
          <Quote className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="افزودن پیوند" aria-label="افزودن پیوند" onMouseDown={(event) => event.preventDefault()} onClick={insertLink}>
          <Link2 className="h-4 w-4" />
        </button>
        <button type="button" className={toolbarButtonClass} title="پاک‌کردن قالب‌بندی" aria-label="پاک‌کردن قالب‌بندی" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand('removeFormat')}>
          <RemoveFormatting className="h-4 w-4" />
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="توضیحات کامل محصول"
        aria-multiline="true"
        dir="rtl"
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        onPaste={(event) => {
          event.preventDefault();
          const text = event.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, text);
          if (editorRef.current) onChange(editorRef.current.innerHTML);
        }}
        className="min-h-56 px-4 py-3 text-sm leading-8 text-stone-800 outline-none [&_blockquote]:my-3 [&_blockquote]:border-r-4 [&_blockquote]:border-[#e4097f] [&_blockquote]:bg-pink-50 [&_blockquote]:px-4 [&_blockquote]:py-2 [&_h2]:my-3 [&_h2]:text-xl [&_h2]:font-black [&_h3]:my-2 [&_h3]:text-lg [&_h3]:font-extrabold [&_li]:mr-5 [&_ol]:list-decimal [&_p]:my-2 [&_ul]:list-disc [&_a]:text-[#c5076d] [&_a]:underline"
      />
      <div className="border-t border-stone-100 px-3 py-1.5 text-[10px] text-stone-400">
        برای قالب‌بندی، متن را انتخاب کنید و ابزار موردنظر را بزنید. محتوا در سایت با همین قالب نمایش داده می‌شود.
      </div>
    </div>
  );
}
