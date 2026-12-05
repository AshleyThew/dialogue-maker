// Sources fetched from a URL at startup. Each one replaces the bundled source
// of the same name once it loads; if the fetch fails the bundled copy is kept.
export interface RemoteSource {
  url: string;
  // Turns the fetched JSON into the source's value (a list or a map).
  transform?: (data: any) => string[] | { [key: string]: any };
}

export const remoteSources: { [key: string]: RemoteSource } = {
  // The release asset itself sends no CORS header, so read the copy CI mirrors
  // to the manifest branch.
  skins: {
    url: 'https://raw.githubusercontent.com/AshleyThew/minescape-skins/manifest/manifest.json',
    transform: (manifest) =>
      Object.keys(manifest?.skins ?? {}).sort((a, b) => a.localeCompare(b)),
  },
  // The resource pack's animated mobs, each name with its clips' names, for an
  // NPC's "animated". The server reads the release's mobs.json, which sends no
  // CORS header either; the pack's mobs/animated.json it is built from names
  // the same mobs and clips.
  pack_mobs: {
    url: 'https://raw.githubusercontent.com/Dablakbandit/minescape-resourcepack/master/mobs/animated.json',
    transform: (data) => {
      const mobs: { [name: string]: string[] } = {};
      (data?.mobs ?? []).forEach((mob: any) => {
        if (mob?.name) {
          mobs[mob.name] = Object.keys(mob.clips ?? {});
        }
      });
      return mobs;
    },
  },
};

export const fetchRemoteSource = async (source: RemoteSource) => {
  const response = await fetch(source.url);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  return source.transform ? source.transform(data) : data;
};
