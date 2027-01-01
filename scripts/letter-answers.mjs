// The two later steps of every repair letter: a right answer, then mistakes a
// person could plausibly make. The first steps are repaired in test-study.mjs.
const fn = (head, body) => `def ${head}:\n${body}\n`;
export const ANSWERS = {
  pots: [
    fn("pots(bowls, size)", "    full = bowls // size\n    if bowls % size > 0:\n        return full + 1\n    return full"),
    fn("pots(bowls, size)", "    return bowls // size + 1"),
    fn("pots(bowls, size)", "    return bowls / size"),
  ],
  fair_share: [
    fn("fair_share(bill, guests)", "    share = bill // guests\n    spare = bill % guests\n    return [share + 1] * spare + [share] * (guests - spare)"),
    fn("fair_share(bill, guests)", "    share = bill // guests\n    return [share + bill % guests] + [share] * (guests - 1)"),
    fn("fair_share(bill, guests)", "    share = bill // guests\n    spare = bill % guests\n    return [share] * (guests - spare) + [share + 1] * spare"),
  ],
  same_guest: [
    fn("same_guest(a, b)", "    return a.lower().split() == b.lower().split()"),
    fn("same_guest(a, b)", '    return a.lower().replace(" ", "") == b.lower().replace(" ", "")'),
    fn("same_guest(a, b)", "    return a.split() == b.split()"),
    fn("same_guest(a, b)", '    return a.strip().lower().split(" ") == b.strip().lower().split(" ")'),
  ],
  guest_list: [
    fn("guest_list(book)", "    guests = []\n    for name in book:\n        name = name.strip().lower()\n        if name and name not in guests:\n            guests.append(name)\n    return guests"),
    fn("guest_list(book)", "    guests = []\n    for name in book:\n        name = name.strip().lower()\n        if name not in guests:\n            guests.append(name)\n    return guests"),
    fn("guest_list(book)", "    return sorted({n.strip().lower() for n in book if n.strip()})"),
  ],
  set_sail: [
    fn("set_sail(wind)", '    if wind < 4:\n        return "wait"\n    elif wind < 7:\n        return "full"\n    elif wind < 10:\n        return "half"\n    return "furl"'),
    fn("set_sail(wind)", '    if wind <= 4:\n        return "wait"\n    elif wind < 7:\n        return "full"\n    elif wind < 10:\n        return "half"\n    return "furl"'),
    fn("set_sail(wind)", '    if wind < 4:\n        return "wait"\n    elif wind <= 7:\n        return "full"\n    elif wind <= 10:\n        return "half"\n    return "furl"'),
  ],
  long_grind: [
    fn("long_grind(winds)", "    run = 0\n    best = 0\n    for wind in winds:\n        if 4 <= wind < 10:\n            run += 1\n        else:\n            run = 0\n        best = max(best, run)\n    return best"),
    fn("long_grind(winds)", "    run = 0\n    for wind in winds:\n        if 4 <= wind < 10:\n            run += 1\n        else:\n            run = 0\n    return run"),
    fn("long_grind(winds)", "    run = 0\n    best = 0\n    for wind in winds:\n        if 4 <= wind < 10:\n            run += 1\n        else:\n            best = max(best, run)\n            run = 0\n    return best"),
  ],
  loads: [
    fn("loads(weights, limit)", "    if not weights:\n        return 0\n    trips = 1\n    boat = 0\n    for weight in weights:\n        if boat + weight > limit:\n            trips += 1\n            boat = weight\n        else:\n            boat += weight\n    return trips"),
    fn("loads(weights, limit)", "    trips = 1\n    boat = 0\n    for weight in weights:\n        if boat + weight > limit:\n            trips += 1\n            boat = weight\n        else:\n            boat += weight\n    return trips"),
    fn("loads(weights, limit)", "    return (sum(weights) + limit - 1) // limit"),
  ],
  last_boat: [
    fn("last_boat(arrivals, room)", "    waiting = 0\n    boats = 0\n    for people in arrivals:\n        waiting += people\n        if waiting > 0:\n            boats += 1\n            waiting -= min(room, waiting)\n    while waiting > 0:\n        boats += 1\n        waiting -= room\n    return boats"),
    fn("last_boat(arrivals, room)", "    waiting = 0\n    boats = 0\n    for people in arrivals:\n        waiting += people\n        if waiting > 0:\n            boats += 1\n            waiting -= room\n    while waiting > 0:\n        boats += 1\n        waiting -= room\n    return boats"),
    fn("last_boat(arrivals, room)", "    waiting = sum(arrivals)\n    boats = 0\n    while waiting > 0:\n        boats += 1\n        waiting -= room\n    return boats"),
  ],
  sale_board: [
    fn("sale_board(prices, cut)", "    sale = []\n    for price in prices:\n        sale.append(max(1, price - cut))\n    return sale"),
    fn("sale_board(prices, cut)", "    sale = []\n    for price in prices:\n        sale.append(price - cut)\n    return sale"),
    fn("sale_board(prices, cut)", "    sale = prices\n    for i in range(len(sale)):\n        sale[i] = max(1, sale[i] - cut)\n    return sale"),
  ],
  repack: [
    fn("repack(cart, n, item)", "    fresh = cart[:]\n    fresh[n] = fresh[n] + [item]\n    return fresh"),
    fn("repack(cart, n, item)", "    fresh = cart[:]\n    fresh[n] += [item]\n    return fresh"),
    fn("repack(cart, n, item)", "    fresh = cart\n    fresh[n] = fresh[n] + [item]\n    return fresh"),
  ],
  week: [
    fn("week(days)", "    totals = []\n    for trays in days:\n        total = 0\n        for count in trays:\n            total += count\n        totals.append(total)\n    return totals"),
    fn("week(days)", "    totals = []\n    for trays in days:\n        for count in trays:\n            total = 0\n            total += count\n        totals.append(total)\n    return totals"),
    fn("week(days)", "    totals = []\n    for trays in days:\n        if trays:\n            totals.append(sum(trays))\n    return totals"),
  ],
  sold_out: [
    fn("sold_out(baked, wanted)", "    shelf = 0\n    for hour in range(len(baked)):\n        shelf += baked[hour] - wanted[hour]\n        if shelf < 0:\n            return hour\n    return -1"),
    fn("sold_out(baked, wanted)", "    shelf = 0\n    for hour in range(len(baked)):\n        shelf += baked[hour] - wanted[hour]\n        if shelf <= 0:\n            return hour\n    return -1"),
    fn("sold_out(baked, wanted)", "    if sum(baked) >= sum(wanted):\n        return -1\n    shelf = 0\n    for hour in range(len(baked)):\n        shelf += baked[hour] - wanted[hour]\n        if shelf < 0:\n            return hour"),
  ],
  first_crack: [
    fn("first_crack(blades, minimum)", "    for i, hardness in enumerate(blades):\n        if hardness < minimum:\n            return i\n    return -1"),
    fn("first_crack(blades, minimum)", "    for i, hardness in enumerate(blades):\n        if hardness < minimum:\n            return i\n        return -1"),
    fn("first_crack(blades, minimum)", "    for i, hardness in enumerate(blades):\n        if hardness <= minimum:\n            return i\n    return -1"),
    fn("first_crack(blades, minimum)", "    if not blades or min(blades) >= minimum:\n        return -1\n    return blades.index(min(blades))"),
  ],
  heats: [
    fn("heats(blades, minimum)", "    total = 0\n    for hardness in blades:\n        goes = 0\n        while hardness < minimum:\n            hardness += 2\n            goes += 1\n        if goes <= 3:\n            total += goes\n    return total"),
    fn("heats(blades, minimum)", "    total = 0\n    for hardness in blades:\n        while hardness < minimum:\n            hardness += 2\n            total += 1\n    return total"),
    fn("heats(blades, minimum)", "    total = 0\n    goes = 0\n    for hardness in blades:\n        while hardness < minimum:\n            hardness += 2\n            goes += 1\n        if goes <= 3:\n            total += goes\n    return total"),
  ],
  shelves: [
    fn("shelves(titles)", "    drawers = {}\n    for title in titles:\n        letter = title[0].upper()\n        drawers[letter] = drawers.get(letter, []) + [title]\n    return drawers"),
    fn("shelves(titles)", "    drawers = {}\n    for title in titles:\n        letter = title[0]\n        drawers[letter] = drawers.get(letter, []) + [title]\n    return drawers"),
    fn("shelves(titles)", "    drawers = {}\n    for title in titles:\n        title = title.upper()\n        drawers[title[0]] = drawers.get(title[0], []) + [title]\n    return drawers"),
  ],
  missing: [
    fn("missing(volumes)", "    gaps = []\n    if not volumes:\n        return gaps\n    for n in range(1, max(volumes) + 1):\n        if n not in volumes:\n            gaps.append(n)\n    return gaps"),
    fn("missing(volumes)", "    gaps = []\n    for n in range(1, max(volumes) + 1):\n        if n not in volumes:\n            gaps.append(n)\n    return gaps"),
    fn("missing(volumes)", "    gaps = []\n    if not volumes:\n        return gaps\n    for n in range(min(volumes), max(volumes)):\n        if n not in volumes:\n            gaps.append(n)\n    return gaps"),
  ],
  recipe: [
    fn("recipe(text)", '    herbs = {}\n    for field in text.split(","):\n        if field.strip():\n            parts = field.split(":")\n            name = parts[0].strip()\n            herbs[name] = herbs.get(name, 0) + int(parts[1])\n    return herbs'),
    fn("recipe(text)", '    herbs = {}\n    for field in text.split(","):\n        if field.strip():\n            parts = field.split(":")\n            herbs[parts[0].strip()] = int(parts[1])\n    return herbs'),
    fn("recipe(text)", '    herbs = {}\n    for field in text.split(","):\n        parts = field.split(":")\n        name = parts[0].strip()\n        herbs[name] = herbs.get(name, 0) + int(parts[1])\n    return herbs'),
  ],
  short_of: [
    fn("short_of(need, jars)", "    missing = {}\n    for herb in need:\n        gap = need[herb] - jars.get(herb, 0)\n        if gap > 0:\n            missing[herb] = gap\n    return missing"),
    fn("short_of(need, jars)", "    missing = {}\n    for herb in need:\n        gap = need[herb] - jars[herb]\n        if gap > 0:\n            missing[herb] = gap\n    return missing"),
    fn("short_of(need, jars)", "    missing = {}\n    for herb in need:\n        missing[herb] = need[herb] - jars.get(herb, 0)\n    return missing"),
    fn("short_of(need, jars)", "    missing = {}\n    for herb in need:\n        if herb not in jars:\n            missing[herb] = need[herb]\n    return missing"),
  ],
  until_bell: [
    fn("until_bell(now, bell)", "    start = now[0] * 60 + now[1]\n    end = bell[0] * 60 + bell[1]\n    return (end - start) % 1440"),
    fn("until_bell(now, bell)", "    start = now[0] * 60 + now[1]\n    end = bell[0] * 60 + bell[1]\n    return max(end - start, start - end)"),
    fn("until_bell(now, bell)", "    start = now[0] * 60 + now[1]\n    end = bell[0] * 60 + bell[1]\n    if end <= start:\n        end += 1440\n    return end - start"),
    fn("until_bell(now, bell)", "    return (bell[0] - now[0]) % 24 * 60 + (bell[1] - now[1]) % 60"),
  ],
  strokes: [
    fn("strokes(hour, count)", "    total = 0\n    for n in range(count):\n        face = (hour + n) % 12\n        if face == 0:\n            total += 12\n        else:\n            total += face\n    return total"),
    fn("strokes(hour, count)", "    total = 0\n    for n in range(count):\n        total += (hour + n) % 12\n    return total"),
    fn("strokes(hour, count)", "    total = 0\n    for n in range(count):\n        face = hour + n\n        if face > 12:\n            face -= 12\n        total += face\n    return total"),
  ],
  handover: [
    fn("handover(reports, last=None)", "    fresh = []\n    for report in reports:\n        if report != last:\n            fresh.append(report)\n        last = report\n    return fresh"),
    fn("handover(reports, last=None)", "    fresh = []\n    for report in reports:\n        if report != last:\n            fresh.append(report)\n    return fresh"),
    fn("handover(reports, last=None)", "    fresh = []\n    last = None\n    for report in reports:\n        if report != last:\n            fresh.append(report)\n        last = report\n    return fresh"),
  ],
  sightings: [
    fn("sightings(notes, earlier=None)", '    seen = {}\n    if earlier is not None:\n        for place in earlier:\n            seen[place] = earlier[place]\n    for place, beast in notes:\n        if beast == "badger":\n            seen[place] = seen.get(place, 0) + 1\n    return seen'),
    fn("sightings(notes, earlier=None)", '    seen = earlier or {}\n    for place, beast in notes:\n        if beast == "badger":\n            seen[place] = seen.get(place, 0) + 1\n    return seen'),
    fn("sightings(notes, earlier={})", '    for place, beast in notes:\n        if beast == "badger":\n            earlier[place] = earlier.get(place, 0) + 1\n    return earlier'),
    fn("sightings(notes, earlier=None)", '    seen = {}\n    for place, beast in notes:\n        if beast == "badger":\n            seen[place] = seen.get(place, 0) + 1\n    return seen'),
  ],
  deepest: [
    fn("deepest(chart)", "    if isinstance(chart, int):\n        return 0\n    deep = 0\n    for piece in chart:\n        deep = max(deep, deepest(piece))\n    return 1 + deep"),
    fn("deepest(chart)", "    if isinstance(chart, int):\n        return 0\n    deep = 0\n    for piece in chart:\n        deep += deepest(piece)\n    return 1 + deep"),
    fn("deepest(chart)", "    if isinstance(chart, int):\n        return 0\n    return 1 + max(deepest(piece) for piece in chart)"),
  ],
  find_star: [
    fn("find_star(chart, star)", "    for i, piece in enumerate(chart):\n        if piece == star:\n            return [i]\n        if isinstance(piece, list):\n            path = find_star(piece, star)\n            if path is not None:\n                return [i] + path\n    return None"),
    fn("find_star(chart, star)", "    for i, piece in enumerate(chart):\n        if piece == star:\n            return [i]\n        if isinstance(piece, list):\n            return [i] + find_star(piece, star)\n    return None"),
    fn("find_star(chart, star)", "    for i, piece in enumerate(chart):\n        if piece == star:\n            return [i]\n        if isinstance(piece, list):\n            path = find_star(piece, star)\n            if path is not None:\n                return path\n    return None"),
    fn("find_star(chart, star)", "    for i, piece in enumerate(chart):\n        if piece == star:\n            return [i]\n    for i, piece in enumerate(chart):\n        if isinstance(piece, list):\n            path = find_star(piece, star)\n            if path is not None:\n                return [i] + path\n    return None"),
  ],
  bundles: [
    fn("bundles(names, size)", "    tied = []\n    for start in range(0, len(names), size):\n        tied.append(names[start:start + size])\n    return tied"),
    fn("bundles(names, size)", "    tied = []\n    for start in range(0, len(names) + 1, size):\n        tied.append(names[start:start + size])\n    return tied"),
    fn("bundles(names, size)", "    tied = []\n    for start in range(0, len(names), size):\n        tied.append(names[start:start + size - 1])\n    return tied"),
  ],
  undelivered: [
    fn("undelivered(rounds, reached)", "    waiting = []\n    for i, names in enumerate(rounds):\n        waiting = waiting + names[reached[i]:]\n    return waiting"),
    fn("undelivered(rounds, reached)", "    waiting = []\n    for i, names in enumerate(rounds):\n        waiting = waiting + names[reached[i] + 1:]\n    return waiting"),
    fn("undelivered(rounds, reached)", "    waiting = []\n    for i, names in enumerate(rounds):\n        waiting = names[reached[i]:]\n    return waiting"),
    fn("undelivered(rounds, reached)", "    waiting = []\n    for i, names in enumerate(rounds):\n        waiting.append(names[reached[i]:])\n    return waiting"),
  ],
};
