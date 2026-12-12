import * as fs from 'fs';
import createEngine, {
  DiagramEngine,
  DiagramModel,
} from '@projectstorm/react-diagrams';
import { NodeFactories } from '..';
import { StartFactory } from '../start/StartNodeFactory';
import { NpcFactory } from './NpcNodeFactory';
import { NpcNodeModel } from './NpcNodeModel';

// Same engine setup as Application.newModel (factories only; no UI state).
const makeEngine = (): DiagramEngine => {
  const engine = createEngine({
    registerDefaultZoomCanvasAction: false,
    registerDefaultDeleteItemsAction: false,
  });
  engine.getNodeFactories().registerFactory(StartFactory);
  NodeFactories.forEach((factory) =>
    engine.getNodeFactories().registerFactory(factory),
  );
  return engine;
};

const load = async (diagram: any): Promise<DiagramModel> => {
  const model = new DiagramModel();
  model.deserializeModel(JSON.parse(JSON.stringify(diagram)), makeEngine());
  // ports resolve their links through promises; let them settle
  await new Promise((resolve) => setTimeout(resolve, 0));
  return model;
};

// What the editor writes on save (BodyWidget createOutput + 2-space JSON).
const save = async (file: any): Promise<string> => {
  const { trees, ...main } = file;
  const output = (await load(main)).serialize() as any;
  output.trees = {};
  for (const [key, value] of Object.entries(trees || {})) {
    output.trees[key] = (await load(value)).serialize();
  }
  return JSON.stringify(output, null, 2);
};

const npcNodesIn = (diagram: any): any[] => {
  const layer = diagram.layers.find((l: any) => l.type === 'diagram-nodes');
  return Object.values(layer.models).filter((n: any) => n.type === 'npc');
};

test('a multi-line ARMOR_STAND title survives save and load', async () => {
  const node = NpcFactory.generateModel(undefined) as NpcNodeModel;
  node.getOptions().entityType = 'ARMOR_STAND';
  node.getOptions().title = '&6Fishing spot\n&7Shrimp and anchovies';
  const model = new DiagramModel();
  model.addNode(node);
  const text = JSON.stringify(model.serialize(), null, 2);
  // one JSON string with a \n escape, no trailing newline
  expect(text).toContain(
    '"title": "&6Fishing spot\\n&7Shrimp and anchovies"',
  );
  const loaded = await load(JSON.parse(text));
  const copy = loaded.getNode(node.getID()) as NpcNodeModel;
  expect(copy).toBeInstanceOf(NpcNodeModel);
  expect(copy.getOptions().title).toBe('&6Fishing spot\n&7Shrimp and anchovies');
  expect(JSON.stringify(loaded.serialize(), null, 2)).toBe(text);
});

// A real dialogue file to round-trip, e.g. tutorial_island/prompts.json.
const FILE = process.env.DIALOGUE_ROUNDTRIP_FILE;

(FILE && fs.existsSync(FILE) ? test : test.skip)(
  'a real dialogue file re-saves byte-identically, also with a multi-line label',
  async () => {
    const text = fs.readFileSync(FILE as string, 'utf8');
    expect(await save(JSON.parse(text))).toBe(text);

    // Give its first ARMOR_STAND npc a two-line title: only that title changes.
    const file = JSON.parse(text);
    const stand = [file, ...Object.values(file.trees || {})]
      .flatMap((d: any) => npcNodesIn(d))
      .find((n: any) => n.entityType === 'ARMOR_STAND');
    expect(stand).toBeDefined();
    const oldTitle = JSON.stringify(stand.title);
    stand.title = `${stand.title}\n&7second line`;
    const expected = text.replace(
      `"title": ${oldTitle}`,
      `"title": ${JSON.stringify(stand.title)}`,
    );
    expect(expected).not.toBe(text);
    expect(await save(file)).toBe(expected);
  },
);
