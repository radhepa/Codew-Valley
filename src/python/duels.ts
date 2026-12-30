import { match, type Bout, type Fight } from "../order/rules.ts";

/** The simulation supplies positional arguments after each turn. Record
 * the outer return (rather than a recursive call inside the strategy). */
export const DUELS = String.raw`
import json as _duel_json

class _DuelLog:
    def __init__(self):
        self.text = ""
    def write(self, text):
        if len(self.text) < 1600:
            self.text += text[:1600-len(self.text)]
        return len(text)
    def flush(self):
        pass

def _pg_duel(source, first, send):
    _pg_set_files(None)
    ns = _pg_new_ns(source)
    sink = _DuelLog()
    previous = sys.gettrace()

    def play(scope):
        fn = scope.get("cast")
        if not callable(fn):
            raise TypeError("Define a function named cast. Keep its name and parameters from the starter.")
        packet = first
        line = 0
        values = {}
        active = None
        def observe(frame, event, arg):
            nonlocal line, active
            if frame.f_code.co_filename != "main.py":
                return None
            if active is None and event == "call":
                active = frame
            if frame is not active:
                return None
            if event == "return":
                line = frame.f_lineno or 0
                for key,value in frame.f_locals.items():
                    if type(key) is not str or key.startswith("__"):
                        continue
                    try:
                        values[key[:60]] = _pg_describe(value)
                    except Exception:
                        pass
                    if len(values) >= 10:
                        break
            return observe
        while packet:
            active = None
            line = 0
            values = {}
            args = _duel_json.loads(packet)
            try:
                sys.settrace(observe)
                returned = fn(*args)
            finally:
                active = None
                sys.settrace(previous)
            packet = send(_duel_json.dumps({
                "spell": returned[:40] if type(returned) is str else None,
                "returned": _pg_describe(returned), "line": line,
                "locals": values, "output": sink.text,
            }))
            sink.text = ""
    try:
        sys.stdout = sink
        return _pg_exec(source, ns, play)
    finally:
        sys.settrace(previous)
        _pg_restore()
`;

type PyProxy={toJs(opts:object):unknown;destroy():void};
export type DuelFn=(source:string,first:string,send:(packet:string)=>string)=>PyProxy;
export function runDuels(fn:DuelFn,source:string,bouts:Bout[]){
  const fights:Fight[]=[];
  let info:Record<string,unknown>={status:"ok"};
  for(const bout of bouts){
    const {fight,first,send}=match(bout);
    const proxy=fn(source,first,send);
    try{
      info=proxy.toJs({dict_converter:Object.fromEntries}) as Record<string,unknown>;
    }finally{proxy.destroy();}
    fights.push(fight);
    if(info.status!=="ok"||!fight.stopped)break;
  }
  return {...info,fights};
}
