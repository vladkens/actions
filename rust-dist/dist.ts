// Targets as listed in the input: separated by spaces, commas or newlines.
export const parseTargets = (text: string): string[] => {
  return text.split(/[\s,]+/).filter(Boolean)
}

export const isApple = (target: string): boolean => {
  return target.endsWith("-apple-darwin")
}

export const isWindows = (target: string): boolean => {
  return target.includes("-windows-")
}

export const archiveName = (name: string, target: string): string => {
  return `${name}-dev-${target}.${isWindows(target) ? "zip" : "tar.gz"}`
}

// The files shipped next to the binaries: the readme and every license file.
export const isShipped = (file: string): boolean => {
  return /^readme(\.md)?$/i.test(file) || /^(licen[cs]e|copying)([.-]|$)/i.test(file)
}

// The directory cargo builds a profile into: `dev` builds into `debug`.
export const profileDir = (profile: string): string => {
  return profile === "dev" ? "debug" : profile
}

type IndexEntry = { vers: string; yanked: boolean; pubtime: string }

// The releases in a crate's crates.io index file, one JSON per line: final versions, not yanked and
// published before `before`, newest first.
export const settledVersions = (index: string, before: number): string[] => {
  const parts = (v: string) => v.split(".").map(Number)
  const newer = (a: string, b: string) => {
    const [x, y] = [parts(a), parts(b)]
    return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]
  }
  return index
    .split("\n")
    .filter(Boolean)
    .map(line => JSON.parse(line) as IndexEntry)
    .filter(x => /^\d+\.\d+\.\d+$/.test(x.vers) && !x.yanked && Date.parse(x.pubtime) < before)
    .map(x => x.vers)
    .sort(newer)
}
