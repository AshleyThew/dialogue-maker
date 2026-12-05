import * as fs from 'fs';
import createEngine, {
  DiagramEngine,
  DiagramModel,
} from '@projectstorm/react-diagrams';
import { NodeFactories } from '..';
import { StartFactory } from '../start/StartNodeFactory';
import { RandomFactory } from './RandomNodeFactory';
import { RandomNodeModel } from './RandomNodeModel';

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

// Ports are named `out-<ms><index>`, so give each one a distinct index.
const makeNode = (branches: number): RandomNodeModel => {
  const node = RandomFactory.generateModel(undefined);
  node.setupPorts();
  for (let i = 1; i < branches; i++) {
    node.addOutPort('❯', i);
  }
  return node;
};

const setOdds = (node: RandomNodeModel, odds: number[]) =>
  node.getOutPorts().forEach((port, i) => node.setOdds(port, odds[i]));

/** serialize -> JSON text -> DiagramModel.deserializeModel -> the random node again */
const roundTrip = (node: RandomNodeModel) => {
  const engine = makeEngine();
  const model = new DiagramModel();
  model.addNode(node);
  const json = JSON.parse(JSON.stringify(model.serialize()));
  const loaded = new DiagramModel();
  loaded.deserializeModel(json, engine);
  const copy = loaded.getNode(node.getID()) as RandomNodeModel;
  expect(copy).toBeInstanceOf(RandomNodeModel);
  return copy;
};

const randomNodesIn = (model: any): any[] => {
  const layer = model.layers.find((l: any) => l.type === 'diagram-nodes');
  return Object.values(layer.models).filter((n: any) => n.type === 'random');
};

test('a fresh node and an all-1 node serialise without odds', () => {
  const node = makeNode(3);
  expect(node.getOddsList()).toEqual([1, 1, 1]);
  expect('odds' in node.serialize()).toBe(false);

  setOdds(node, [1, 1, 1]);
  expect('odds' in node.serialize()).toBe(false);

  // set away from 1 and back again
  setOdds(node, [2, 1, 1]);
  setOdds(node, [1, 1, 1]);
  expect('odds' in node.serialize()).toBe(false);
  expect('odds' in roundTrip(node).serialize()).toBe(false);
});

test('odds survive serialize -> deserialize -> serialize', () => {
  const node = makeNode(3);
  setOdds(node, [3, 1, 1]);
  const first = JSON.parse(JSON.stringify(node.serialize()));
  expect(first.odds).toEqual([3, 1, 1]);
  expect(first.odds).toHaveLength(first.portsOutOrder.length);

  const copy = roundTrip(node);
  expect(copy.getOddsList()).toEqual([3, 1, 1]);
  expect(JSON.parse(JSON.stringify(copy.serialize()))).toEqual(first);
});

test('zero weights are kept', () => {
  const node = makeNode(2);
  setOdds(node, [0, 0]);
  expect(roundTrip(node).serialize().odds).toEqual([0, 0]);
});

test('deleting the middle branch drops its weight', () => {
  const node = makeNode(3);
  setOdds(node, [3, 5, 1]);
  const removed = node.getOutPorts()[1];
  node.removeOutPort(removed);
  expect(node.getOutPorts()).toHaveLength(2);
  expect(node.getOddsList()).toEqual([3, 1]);
  const out = node.serialize();
  expect(out.odds).toEqual([3, 1]);
  // the removed port is gone from the saved ports too
  expect(out.ports.map((p: any) => p.id)).not.toContain(removed.getID());
  expect(roundTrip(node).getOddsList()).toEqual([3, 1]);
});

test('adding a branch gives it weight 1', () => {
  const node = makeNode(2);
  setOdds(node, [4, 2]);
  node.addOutPort('❯', 9);
  expect(node.getOddsList()).toEqual([4, 2, 1]);
});

test('a clone keeps its own copy of the odds', () => {
  const node = makeNode(3);
  setOdds(node, [3, 5, 1]);
  const clone = node.clone({}) as RandomNodeModel;
  expect(clone.getID()).not.toBe(node.getID());
  expect(clone.getOddsList()).toEqual([3, 5, 1]);
  expect(clone.serialize().odds).toEqual([3, 5, 1]);

  setOdds(clone, [7, 7, 7]);
  expect(node.getOddsList()).toEqual([3, 5, 1]);
  setOdds(node, [1, 1, 2]);
  expect(clone.getOddsList()).toEqual([7, 7, 7]);
});

const legacyDiagram = () => {
  // A random node as the editor saves it today (no odds key), alone in a diagram.
  const node = makeNode(3);
  const model = new DiagramModel();
  model.addNode(node);
  const json = JSON.parse(JSON.stringify(model.serialize()));
  const raw = randomNodesIn(json)[0];
  expect('odds' in raw).toBe(false);
  return { json, raw };
};

test('a legacy node without odds loads as all 1 and re-saves identically', () => {
  const { json, raw } = legacyDiagram();
  const loaded = new DiagramModel();
  loaded.deserializeModel(json, makeEngine());
  const node = loaded.getNode(raw.id) as RandomNodeModel;
  expect(node.getOddsList()).toEqual([1, 1, 1]);
  const again = JSON.parse(JSON.stringify(node.serialize()));
  expect('odds' in again).toBe(false);
  expect(again).toEqual(raw);
});

test.each([
  ['not an array', 'nope', [1, 1, 1]],
  ['null', null, [1, 1, 1]],
  ['an object', { 0: 3 }, [1, 1, 1]],
  ['too short', [3, 2], [1, 1, 1]],
  ['too long', [3, 2, 1, 4], [1, 1, 1]],
  ['empty', [], [1, 1, 1]],
  ['bad entries', [-2, 'x', 4], [1, 1, 4]],
  ['NaN / null / fractional', [NaN, null, 2.5], [1, 1, 1]],
])('malformed odds (%s) fall back', (_label, odds, expected) => {
  const { json, raw } = legacyDiagram();
  raw.odds = odds;
  const loaded = new DiagramModel();
  loaded.deserializeModel(json, makeEngine());
  const node = loaded.getNode(raw.id) as RandomNodeModel;
  expect(node.getOddsList()).toEqual(expected);
  // all-1 results write no odds key; anything else writes the sanitised array
  const allOne = (expected as number[]).every((v) => v === 1);
  const out = node.serialize();
  expect('odds' in out).toBe(!allOne);
  expect(out.odds).toEqual(allOne ? undefined : expected);
});

const SANDY =
  'C:/Users/Ashley Thew/Documents/Projects/MineScape/repository/MineScape/dialogue/regions/brimhaven/sandy.json';

(fs.existsSync(SANDY) ? test : test.skip)(
  'sandy.json random nodes load and re-save without odds',
  async () => {
    const file = JSON.parse(fs.readFileSync(SANDY, 'utf8'));
    const diagrams = [file, ...Object.values(file.trees || {})];
    let checked = 0;
    for (const diagram of diagrams as any[]) {
      const originals = randomNodesIn(diagram);
      if (originals.length === 0) {
        continue;
      }
      const input = JSON.parse(JSON.stringify(diagram));
      const loaded = new DiagramModel();
      loaded.deserializeModel(input, makeEngine());
      // ports resolve their links through promises; let them settle
      await new Promise((resolve) => setTimeout(resolve, 0));
      const saved = JSON.parse(JSON.stringify(loaded.serialize()));
      const resaved = randomNodesIn(saved);
      expect(resaved).toHaveLength(originals.length);
      for (const original of originals) {
        expect('odds' in original).toBe(false);
        const node = loaded.getNode(original.id) as RandomNodeModel;
        expect(node).toBeInstanceOf(RandomNodeModel);
        expect(node.getOddsList()).toEqual(
          original.portsOutOrder.map(() => 1),
        );
        const again = resaved.find((n: any) => n.id === original.id);
        expect('odds' in again).toBe(false);
        expect(again).toEqual(original);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
    // eslint-disable-next-line no-console
    console.log(`sandy.json: checked ${checked} random node(s)`);
  },
);
