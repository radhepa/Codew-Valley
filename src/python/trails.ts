/** World commands are real Python callables in the learner's namespace.
 * A whole program runs in the worker. The renderer plays its immutable footsteps. */
export const TRAILS = String.raw`
class _TrailOutput:
    def __init__(self):
        self.text = ""
    def write(self, text):
        if len(self.text) < 4000:
            self.text += text[:4000-len(self.text)]
        return len(text)
    def flush(self):
        pass

class _LanternPath:
    delta = [(0,-1),(1,0),(0,1),(-1,0)]
    names = {".":"path","~":"water","#":"rock","*":"bud","+":"lit","H":"arch",
             "k":"key","D":"gate","L":"left","R":"right"}
    directions = ("north","east","south","west")
    sides = {"front":0, "right":1, "back":2, "left":3}
    def __init__(self, board):
        self.grid = [list(row) for row in board["rows"]]
        self.height, self.width = len(self.grid), len(self.grid[0])
        self.ribbon_text = board.get("ribbon","")
        self.frames = []
        self.action_lines = set()
        self.buds = 0
        self.keys = 0
        self.observations = 0
        self.failed = ""
        for z,row in enumerate(self.grid):
            for x,cell in enumerate(row):
                if cell in "^>v<":
                    self.x,self.z,self.dir = x,z,"^>v<".index(cell)
                    row[x] = "."
                if cell == "*":
                    self.buds += 1
        self.record("start")

    def record(self, action, change=""):
        if len(self.frames) >= 257:
            self.failed = "Wick needs a rest after 256 actions. Look for a turn or a loop that repeats."
            raise _PgTrailHalt(self.failed)
        line, values = 0, {}
        if action != "start":
            frame = sys._getframe(1)
            while frame and frame.f_code.co_filename != "main.py":
                frame = frame.f_back
            if frame:
                line = frame.f_lineno
                self.action_lines.add(line)
                for k,v in frame.f_locals.items():
                    if type(k) is str and not k.startswith("_") and not callable(v):
                        try: values[k[:48]] = _pg_describe(v)[:84]
                        except Exception: pass
                        if len(values) >= 6: break
        self.frames.append({"x":self.x, "z":self.z, "dir":self.dir, "action":action, "line":line,
                            "change":change, "keys":self.keys, "left":self.buds, "values":values})

    def halt(self, msg):
        self.failed = msg
        self.record("blocked")
        raise _PgTrailHalt(msg)

    def observe(self):
        self.observations += 1
        if self.observations > 2400:
            self.halt("Wick looked around 2,400 times. Is your loop missing an action?")

    def tile(self, x, z):
        if x < 0 or x >= self.width or z < 0 or z >= self.height:
            return "edge"
        return self.names[self.grid[z][x]]

    def offset(self, side):
        if type(side) is not str or side not in self.sides:
            self.halt('Look toward "front", "left", "right" or "back".')
        return self.delta[(self.dir + self.sides[side]) % 4]

    def ahead(self, side="front"):
        self.observe()
        dx,dz = self.offset(side)
        return self.tile(self.x+dx,self.z+dz)

    def here(self):
        self.observe()
        return self.tile(self.x,self.z)

    def can_step(self, side="front"):
        tile = self.ahead(side)
        return tile not in ("rock","edge","water") and (tile != "gate" or self.keys > 0)

    def position(self):
        self.observe()
        return self.x,self.z

    def heading(self):
        self.observe()
        return self.directions[self.dir]

    def remaining(self):
        self.observe()
        return self.buds

    def ribbon(self):
        self.observe()
        return self.ribbon_text

    def peek(self, x, z):
        self.observe()
        if type(x) is not int or type(z) is not int:
            self.halt("The column and row in peek(x, z) must be whole numbers.")
        return self.tile(x,z)

    def left(self):
        self.dir = (self.dir-1) % 4
        self.record("left")

    def right(self):
        self.dir = (self.dir+1) % 4
        self.record("right")

    def light(self):
        if self.here() == "lit":
            self.halt("This flower is already glowing. Move on to another bud.")
        if self.here() != "bud":
            self.halt("No flower under Wick’s paws. Stand on a closed bud to light it.")
        self.grid[self.z][self.x] = "+"
        self.buds -= 1
        self.record("light", "+")

    def move(self, hopping):
        dx,dz = self.delta[self.dir]
        x,z = self.x+dx,self.z+dz
        if hopping:
            if self.tile(x,z) != "water":
                self.halt("Wick can hop across one water tile. The next tile isn’t water.")
            x,z = x+dx,z+dz
        tile = self.tile(x,z)
        if tile == "edge":
            self.halt("That’s the edge of the island. Check Wick’s nose and the distance.")
        if tile == "rock":
            self.halt("Stone in the way! Turn on the previous tile or try a different path.")
        if tile == "water":
            self.halt("Wick needs dry ground to land on." if hopping else "Water ahead. Turn on dry land or hop a single gap.")
        change = ""
        if tile == "gate":
            if not self.keys:
                self.halt("The gate needs a key. Walk onto the gold key first.")
            self.keys -= 1
            change = "."
        if tile == "key":
            self.keys += 1
            change = "."
        self.x,self.z = x,z
        if change:
            self.grid[z][x] = change
        self.record("hop" if hopping else "step",change)

    def step(self, n=1):
        if type(n) is not int or not 0 <= n <= 256:
            self.halt("Give step a whole number from 0 to 256. Turn around to go back.")
        for _ in range(n):
            self.move(False)
        if n == 0:
            self.observe()

    def hop(self):
        self.move(True)

    def run(self, source):
        ns = _pg_new_ns(source)
        for name in ("step","left","right","light","hop","ahead","here","can_step","position",
                     "heading","remaining","ribbon","peek"):
            ns[name] = getattr(self,name)
        sink = _TrailOutput()
        sys.stdout = sink
        result = _pg_exec(source, ns)
        passed = not self.failed and self.buds == 0 and self.tile(self.x,self.z) == "arch" and result["status"] == "ok"
        if self.failed:
            reason = self.failed
        elif result["status"] != "ok":
            reason = result.get("message") or "The journey stopped early."
        elif passed:
            reason = "Every flower is lit. Wick made it home!"
        elif len(self.frames) == 1:
            reason = "Wick is still at the start. Call an action with parentheses to begin."
        elif self.buds:
            reason = str(self.buds) + (" bud is still dark." if self.buds == 1 else " buds are still dark.") + " Stand on each bud and light it."
        else:
            reason = ("The flowers are lit. " if "+" in sum(self.grid, []) else "") + "Finish with Wick under the arch."
        return result, {"passed":passed,"reason":reason,"frames":self.frames,"lines":len(self.action_lines),"output":sink.text}

def _pg_trails(source, fields):
    _pg_set_files(None)
    trips = []
    result = {"status":"ok"}
    for board in fields:
        try:
            result, trip = _LanternPath(board).run(source)
            trips.append(trip)
            if result["status"] != "ok":
                break
        finally:
            _pg_restore()
    result["trips"] = trips
    return result
`;
