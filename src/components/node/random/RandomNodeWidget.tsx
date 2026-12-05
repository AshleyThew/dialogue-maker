import * as _ from "lodash";
import { BaseNodeProps, BaseNodeWidget, S } from "../base";
import { RandomNodeModel } from "./RandomNodeModel";

import { C } from "../../editor/Condition";

export interface RandomNodeProps extends BaseNodeProps<RandomNodeModel> {}

export class RandomNodeWidget extends BaseNodeWidget<RandomNodeProps> {
	render() {
		const total = this.props.node.getOddsList().reduce((sum, value) => sum + value, 0);
		return super.construct(
			<>
				{this.props.node.getOutPorts().map((port, index) => {
					const odds = this.props.node.getOdds(port);
					var color = "linear-gradient(rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.2));";

					if (_.size(port.getLinks()) === 0) {
						color = "linear-gradient(rgb(248, 8, 8), rgb(248, 8, 8))";
					}
					return (
						<div key={`p${index}`} style={{ color: "black", display: "flex", justifyContent: "space-between" }}>
							<div style={{ minWidth: "85%", display: "flex", alignItems: "center", gap: "3px", paddingRight: "12px" }}>
								<input
									data-no-drag
									type="number"
									min={0}
									step={1}
									title="Odds: how often this branch is picked, relative to the others"
									value={odds}
									style={{ width: "3.5em", font: "inherit", fontSize: "11px", color: "black", background: "rgba(187, 187, 187, 0.3)", border: "none", borderRadius: "3px", padding: "0 2px" }}
									onKeyDown={(e) => e.stopPropagation()}
									onChange={(e) => {
										// leave the field alone while it is empty mid-edit; blur restores the stored value
										if (e.target.value === "") {
											return;
										}
										const value = e.target.valueAsNumber;
										this.props.node.setOdds(port, Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0);
										this.forceUpdate();
										this.props.engine.repaintCanvas();
									}}
									onBlur={() => this.forceUpdate()}
								/>
								{total > 0 ? (
									<span style={{ color: "black" }}>{Math.round((odds / total) * 100)}%</span>
								) : (
									<span style={{ color: "#ee0c0c", fontWeight: "bold" }} title="All odds are 0: every branch will get an equal chance">
										-
									</span>
								)}
							</div>
							{index !== 0 ? (
								<C.DeleteLine
									data-no-drag
									title="Remove condition"
									onClick={() => {
										this.props.node.removeOutPort(port);
										this.props.engine.repaintCanvas();
									}}
								>
									&#x268A;
								</C.DeleteLine>
							) : (
								<></>
							)}
							<div style={{ color: "white", display: "flex", alignItems: "center" }}>
								<S.PortOut color={color}>
									<S.PortsContainer>{this.generatePort(port)}</S.PortsContainer>
								</S.PortOut>
							</div>
						</div>
					);
				})}
			</>
		);
	}

	renderHeader(): JSX.Element {
		return (
			<>
				{super.renderHeader()}
				<C.Plus
					data-no-drag
					title="Add option"
					style={{ marginLeft: "2px", marginRight: "0px" }}
					onClick={(e) => {
						this.props.node.addOutPort("❯");
						this.forceUpdate();
					}}
				>
					&#x271A;
				</C.Plus>
			</>
		);
	}

	renderOutPorts(required?: boolean): JSX.Element {
		return undefined;
	}
}
