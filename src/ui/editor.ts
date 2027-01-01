import { EditorView, keymap, lineNumbers, highlightActiveLine, Decoration, type DecorationSet } from "@codemirror/view";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting, indentUnit, bracketMatching } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

// The rune stone's dark face, with a brass caret and mint names.
const theme = EditorView.theme(
  {
    "&": { backgroundColor: "var(--code-bg)", color: "var(--code-ink)" },
    ".cm-content": { fontFamily: "var(--mono)", padding: "12px 0", caretColor: "#ffd257" },
    // opaque: long lines scroll away under the numbers
    ".cm-gutters": { backgroundColor: "#0d2831", color: "#8fb3b5", border: "none", paddingLeft: "6px" },
    ".cm-activeLine": { backgroundColor: "rgba(255,255,255,0.04)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#c8bfac" },
    "&.cm-focused .cm-cursor": { borderLeftColor: "#ffd257", borderLeftWidth: "2px" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "rgba(214, 177, 106, 0.22) !important" },
    ".cm-matchingBracket": { backgroundColor: "rgba(95, 199, 173, 0.22)", outline: "none" },
    ".cm-scroller": { lineHeight: "1.6" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "#ffab8b", fontWeight: "600" },
  { tag: [t.string, t.special(t.string)], color: "#a1e5a7" },
  { tag: t.number, color: "#e3c27d" },
  { tag: [t.bool, t.null], color: "#e3c27d", fontWeight: "600" },
  { tag: t.comment, color: "#97b2b2", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#7de6e0" },
  { tag: t.standard(t.variableName), color: "#7de6e0" },
  { tag: t.propertyName, color: "#d9c3a5" },
  { tag: t.operator, color: "#c8bfac" },
  { tag: t.variableName, color: "#e9e3d5" },
]);

const setError = StateEffect.define<number | null>();
const errorField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setError)) {
        if (e.value == null || e.value < 1 || e.value > tr.state.doc.lines) deco = Decoration.none;
        else deco = Decoration.set([Decoration.line({ class: "cm-error-line" }).range(tr.state.doc.line(e.value).from)]);
      }
    }
    if (tr.docChanged) deco = Decoration.none;
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export interface CodeEditor {
  view: EditorView;
  get(): string;
  set(code: string): void;
  markError(line: number | null): void;
  markStep(line: number | null, localScroll?: boolean): void;
  focus(): void;
}

export function createEditor(parent: HTMLElement, doc: string, onChange: (code: string) => void, onRun: () => void, wrap = false, readOnly = false): CodeEditor {
  // el() builds in a template's own document. The browser keeps CodeMirror's observer if it starts
  // there, even once disconnected, and with it the whole sheet. Move the sheet to the page first.
  if (parent.ownerDocument !== document) {
    let top: Element = parent;
    while (top.parentElement) top = top.parentElement;
    document.adoptNode(top);
  }
  const setStep = StateEffect.define<number | null>();
  const steps = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(deco, tr) {
      if (tr.docChanged) return Decoration.none;
      for (const e of tr.effects) if (e.is(setStep)) {
        if (!e.value || e.value > tr.state.doc.lines) return Decoration.none;
        return Decoration.set([Decoration.line({ class: "cm-study-line" }).range(tr.state.doc.line(e.value).from)]);
      }
      return deco;
    },
    provide: f => EditorView.decorations.from(f),
  });
  // the stone's edge casts a shadow while a line runs on beneath it
  const edge = ({ scrollDOM: s }: EditorView) => parent.classList.toggle("more", s.scrollWidth - s.clientWidth - s.scrollLeft > 2);
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        lineNumbers(),
        readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : [],
        wrap ? EditorView.lineWrapping : [],
        highlightActiveLine(),
        history(),
        bracketMatching(),
        indentUnit.of("    "),
        EditorState.tabSize.of(4),
        python(),
        theme,
        syntaxHighlighting(highlight),
        errorField,
        steps,
        keymap.of([{ key: "Mod-Enter", run: () => (onRun(), true) }, indentWithTab, ...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChange(u.state.doc.toString());
          if (u.docChanged || u.geometryChanged) edge(u.view);
        }),
        EditorView.contentAttributes.of({ "aria-label": readOnly ? "Python source, read only" : "Python code editor", spellcheck: "false", autocorrect: "off", autocapitalize: "off" }),
      ],
    }),
  });
  view.scrollDOM.addEventListener("scroll", () => edge(view), { passive: true });
  return {
    view,
    get: () => view.state.doc.toString(),
    set: (code) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } }),
    markError: (line) => view.dispatch({ effects: setError.of(line) }),
    markStep(line, localScroll = false) {
      const offset = line && line > 0 && line <= view.state.doc.lines ? view.state.doc.line(line).from : null;
      if (offset === null) { view.dispatch({ effects: setStep.of(null) }); return; }
      if (!localScroll) {
        view.dispatch({ effects: [setStep.of(line), EditorView.scrollIntoView(offset, { y: "nearest" })] });
        return;
      }
      // During a replay on a phone, bringing the entire editor into view
      // would push the action off the top of the sheet on every turn.
      view.dispatch({ effects: setStep.of(line) });
      const doc = view.state.doc;
      view.requestMeasure({
        key: setStep,
        read(v) {
          if (v.state.doc !== doc) return null;
          const { top, bottom } = v.lineBlockAt(offset);
          const { scrollTop, clientHeight } = v.scrollDOM;
          const start = top + v.documentPadding.top;
          const end = bottom + v.documentPadding.top;
          if (start < scrollTop) return start;
          if (end > scrollTop + clientHeight) return Math.min(start, end - clientHeight);
          return null;
        },
        write(y, v) { if (y !== null) v.scrollDOM.scrollTop = y; },
      });
    },
    focus: () => view.focus(),
  };
}
