// Posed skins are skin manifest entries named <BASE>@<POSE>, pose upper-cased
// (e.g. HAM_MEMBER_MALE@CHAIR). The server reads the posed name from the same
// field as a plain skin, so a stored skin value is BASE or BASE@POSE.
const SEPARATOR = '@';

// Splits a stored value into its skin and its pose (lower-case, '' for none).
export const splitSkin = (value: string) => {
  const at = value.indexOf(SEPARATOR);
  return at === -1
    ? { base: value, pose: '' }
    : { base: value.slice(0, at), pose: value.slice(at + 1).toLowerCase() };
};

export const joinSkin = (base: string, pose: string) =>
  pose ? `${base}${SEPARATOR}${pose.toUpperCase()}` : base;

// The skins to offer in a skin list: posed entries are picked with the pose.
export const baseSkins = (names: string[]) =>
  names.filter((name) => !name.includes(SEPARATOR));

// The poses the manifest has for a skin, lower-case.
export const posesFor = (names: string[], base: string) => {
  const prefix = base + SEPARATOR;
  return base
    ? names
        .filter((name) => name.startsWith(prefix))
        .map((name) => name.slice(prefix.length).toLowerCase())
        .sort()
    : [];
};

// The value after picking another skin: the pose is kept only when the new
// skin has it. A typed BASE@POSE is taken as it is.
export const changeBase = (names: string[], value: string, base: string) => {
  if (base.includes(SEPARATOR)) {
    const typed = splitSkin(base);
    return joinSkin(typed.base, typed.pose);
  }
  const { pose } = splitSkin(value);
  return joinSkin(base, posesFor(names, base).includes(pose) ? pose : '');
};

// A posed value whose entry is not in the manifest (stale or not published).
export const isMissingPose = (names: string[], value: string) =>
  splitSkin(value).pose !== '' && !names.includes(value);
