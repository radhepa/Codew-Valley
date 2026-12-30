/** A separate opt-in run. Never trace hidden tests or reinterpret user expressions in JS. */
export const TRACE = String.raw`
def _pg_describe(value, depth=0):
    # A snapshot must not call a learner's __repr__, consume their generator,
    # or retain a mutable container that later steps will change.
    t = type(value)
    if value is None or t in (bool, float, complex):
        return repr(value)
    if t is int:
        return repr(value) if value.bit_length() < 400 else "<large integer>"
    if t in (str, bytes):
        return repr(value[:90]) + ("…" if len(value) > 90 else "")
    if t in (list, tuple, set, dict, frozenset):
        if depth >= 2:
            return "…"
        if not value:
            return repr(value)
        left, right = ("[", "]") if t is list else ("(", ")") if t is tuple else ("{", "}")
        out = []
        for i, item in enumerate(value):
            if i == 6:
                out.append("…")
                break
            part = _pg_describe(item, depth + 1)
            if t is dict:
                part += ": " + _pg_describe(value[item], depth + 1)
            out.append(part)
        return (left + ", ".join(out) + ("," if t is tuple and len(value) == 1 else "") + right)[:160]
    return "<" + t.__name__[:48] + ">"

def _pg_trace(source, files=None):
    _pg_set_files(files)
    ns = _pg_new_ns(source)
    steps = []
    limit = 320
    previous = sys.gettrace()
    class Output:
        def __init__(self, destination):
            self.destination = destination
            self.length = 0
        def write(self, s):
            self.length += len(s)
            return self.destination.write(s)
        def flush(self):
            self.destination.flush()
        def __getattr__(self, name):
            return getattr(self.destination, name)
    dest = Output(sys.stdout)
    def observe(frame, event, arg):
        if frame.f_code.co_filename != "main.py":
            return None
        if event == "call":
            return observe
        if event not in ("line", "return", "exception") or not frame.f_lineno:
            return observe
        if len(steps) >= limit:
            raise _PgTraceEnd()
        names = {}
        for key, value in frame.f_locals.items():
            if type(key) is not str or key.startswith("__"):
                continue
            try:
                names[key[:80]] = _pg_describe(value)
            except Exception:
                names[key[:80]] = "…"
            if len(names) >= 18:
                break
        detail = ""
        if event == "exception":
            detail = arg[0].__name__
        elif event == "return":
            detail = _pg_describe(arg)
        steps.append({"line": frame.f_lineno, "scope": frame.f_code.co_name, "event": event,
                      "detail": detail, "variables": names, "printed": dest.length})
        return observe
    try:
        sys.stdout = dest
        sys.settrace(observe)
        result = _pg_exec(source, ns)
        result["steps"] = steps
        return result
    finally:
        sys.settrace(previous)
        _pg_restore()
`;
