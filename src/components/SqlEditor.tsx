'use client';

import { sql, SQLite } from '@codemirror/lang-sql';
import { Prec } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { basicSetup, EditorView } from 'codemirror';
import { useEffect, useRef } from 'react';

type Props = { value: string; onChange: (v: string) => void; onRun: () => void };

export default function SqlEditor(props: Props) {
  const parent = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    view.current = new EditorView({
      doc: latest.current.value,
      parent: parent.current!,
      extensions: [
        // highest priority: basicSetup already uses Ctrl+Enter for "new line"
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.onRun(), true) }])),
        basicSetup,
        sql({ dialect: SQLite, upperCaseKeywords: true }),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'SQL query' }),
        EditorView.theme({ '&': { fontSize: '14px' }, '.cm-content, .cm-gutter': { minHeight: '150px' }, '.cm-scroller': { maxHeight: '320px' } }),
        EditorView.updateListener.of((u) => u.docChanged && latest.current.onChange(u.state.doc.toString())),
      ],
    });
    return () => view.current?.destroy();
  }, []);

  // outside changes, such as loading a colleague's query
  useEffect(() => {
    const v = view.current!;
    if (v.state.doc.toString() !== props.value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: props.value } });
  }, [props.value]);

  return <div ref={parent} className="overflow-hidden rounded-lg border border-slate-300 bg-white" />;
}
