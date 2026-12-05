import { DeserializeEvent } from "@projectstorm/react-canvas-core";
import { DefaultPortModel } from "@projectstorm/react-diagrams";
import { BaseNodeModel, BaseNodeModelGenerics, BaseNodeModelOptions } from "../base";
import { RandomFactory } from "./RandomNodeFactory";

export interface RandomNodeModelOptions extends BaseNodeModelOptions {}

export interface RandomNodeModelGenerics extends BaseNodeModelGenerics<RandomNodeModelOptions> {}

export const DEFAULT_ODDS = 1;

/** A stored weight is a non-negative integer; anything else falls back to the default. */
export function sanitizeOdds(value: any): number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : DEFAULT_ODDS;
}

export class RandomNodeModel extends BaseNodeModel<RandomNodeModelGenerics> {
	/** Weight of each out port, keyed by port id. Ports without an entry have the default weight. */
	protected odds: { [portId: string]: number };

	constructor(options?: RandomNodeModelOptions);
	constructor(options: any = {}) {
		if (typeof options === "string") {
			options = {};
		}
		super({
			type: "random",
			title: "Random",
			editableTitle: false,
			inputs: 1,
			outputs: 1,
			...options,
		});
		this.odds = {};
	}

	getOdds(port: DefaultPortModel): number {
		const value = this.odds[port.getID()];
		return value === undefined ? DEFAULT_ODDS : value;
	}

	setOdds(port: DefaultPortModel, value: number): void {
		this.odds[port.getID()] = sanitizeOdds(value);
	}

	/** Weights in out-port order. */
	getOddsList(): number[] {
		return this.getOutPorts().map((port) => this.getOdds(port));
	}

	removeOutPort(port: DefaultPortModel): void {
		Object.values(port.getLinks()).forEach((link) => link.remove());
		this.removePort(port);
		delete this.odds[port.getID()];
	}

	doClone(lookupTable: {}, clone: any): void {
		super.doClone(lookupTable, clone);
		// ports get new ids when cloned; re-key the weights onto the cloned ports
		const odds: { [portId: string]: number } = {};
		this.getOutPorts().forEach((port) => {
			const clonedPort = lookupTable[port.getID()];
			if (clonedPort) {
				odds[clonedPort.getID()] = this.getOdds(port);
			}
		});
		clone.odds = odds;
	}

	deserialize(event: DeserializeEvent<this>): void {
		super.deserialize(event);
		this.options.color = RandomFactory.options.color;
		this.odds = {};
		const odds = event.data.odds;
		if (Array.isArray(odds) && odds.length === this.portsOut.length) {
			this.portsOut.forEach((port, index) => {
				if (port) {
					this.odds[port.getID()] = sanitizeOdds(odds[index]);
				}
			});
		}
	}

	serialize(): any {
		const odds = this.getOddsList();
		if (odds.every((value) => value === DEFAULT_ODDS)) {
			return super.serialize();
		}
		return {
			...super.serialize(),
			odds: odds,
		};
	}
}
