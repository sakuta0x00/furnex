const is_numeric = (str: string) => {
  return /^\d+$/.test(str);
}

export const parseTimeToMs = (hardduration: string) => {
  hardduration = hardduration.split(" ").join("")
  let usedtimes: string[] = []
  let currentitem: string | [] = ''
  let duration = 0

  const objtimes: {[key: string]: number} = {}
  for (let item of hardduration) {
    if (is_numeric(item)) {
      currentitem += item
    } else {
      if (!usedtimes.includes(item)) {
        if (typeof currentitem === "string") {
          objtimes[item] = parseInt(currentitem)
        }
        currentitem = []
        usedtimes.push(item)
      }
    }
  }

  duration += (objtimes.d || 0) * 24 * 60 * 60
  duration += (objtimes.h || 0) * 60 * 60
  duration += (objtimes.m || 0) * 60
  duration += (objtimes.s || 0)

  return duration * 1000
}