import React from 'react';
import { BaseNodeProps, BaseNodeWidget } from '../base';
import { C, ConditionBlock } from '../../editor/Condition';
import { ActionBlock } from '../../editor/Action';
import { DropdownInput, EditableInput } from '../../editor/Inputs';
import { DialogueContext } from '../../DialogueContext';
import { createLabels } from '../../../utils/Utils';
import {
  ActionBuilderRow,
  ActionBuilderRowType,
  ActionBuilderNodeModel,
} from './ActionBuilderNodeModel';

export interface ActionBuilderNodeProps extends BaseNodeProps<ActionBuilderNodeModel> {}

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  marginBottom: '3px',
};

const rowControlStyle: React.CSSProperties = {
  fontWeight: 700,
  cursor: 'pointer',
  marginRight: '2px',
};

const footerStyle: React.CSSProperties = {
  borderTop: '1px solid rgba(0,0,0,0.2)',
  paddingTop: '6px',
  marginTop: '4px',
};

const rowTypeOptions = createLabels([
  'track',
  'debug',
  'movement',
  'repeat',
  'actionType',
  'itemsRequired',
  'itemsReplace',
  'initCheck',
  'validCheck',
  'startAction',
  'finishAction',
  'cancelAction',
  'tickConsumer',
]);

const ActionBuilderBlock = (props: {
  node: ActionBuilderNodeModel;
  repaint: () => void;
}) => {
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);
  const context = React.useContext(DialogueContext);
  const builder = props.node.getOptions().builder;
  builder.rows = builder.rows || [];
  if (builder.rows.length === 0) {
    builder.rows.push(new ActionBuilderRow({ type: 'track' }));
  }

  const update = () => {
    forceUpdate();
    props.repaint();
  };

  const items = createLabels(context?.sources?.items || []);

  const renderTypeFields = (row: ActionBuilderRow) => {
    if (row.type === 'movement') {
      return (
        <>
          <span>distance</span>
          <EditableInput
            value={String(row.distance || 1)}
            setValue={(value) => {
              row.distance = Number(value || 1);
              update();
            }}
            placeholder="1.0"
            minLength={4}
          />
        </>
      );
    }

    if (row.type === 'repeat') {
      return (
        <>
          <span>repeatTime</span>
          <EditableInput
            value={String(row.repeatTime || 1)}
            setValue={(value) => {
              row.repeatTime = Number(value || 1);
              update();
            }}
            placeholder="ticks"
            minLength={4}
            number
          />
        </>
      );
    }

    if (row.type === 'actionType') {
      return (
        <>
          <span>class</span>
          <EditableInput
            value={row.actionType || ''}
            setValue={(value) => {
              row.actionType = value;
              update();
            }}
            placeholder="com.example.MyAction"
            minLength={24}
          />
        </>
      );
    }

    if (row.type === 'itemsRequired') {
      return (
        <>
          <DropdownInput
            values={items}
            value={row.item || ''}
            setValue={(value: string) => {
              row.item = value;
              update();
            }}
            placeholder="item"
            creatable
          />
          <EditableInput
            value={String(row.amount || 1)}
            setValue={(value) => {
              row.amount = Number(value || 1);
              update();
            }}
            placeholder="x"
            minLength={2}
            number
          />
          <label>
            <input
              data-no-drag
              type="checkbox"
              checked={row.takeAtStart}
              onChange={() => {
                row.takeAtStart = !row.takeAtStart;
                update();
              }}
            />{' '}
            takeAtStart
          </label>
        </>
      );
    }

    if (row.type === 'itemsReplace') {
      return (
        <>
          <DropdownInput
            values={items}
            value={row.item || ''}
            setValue={(value: string) => {
              row.item = value;
              update();
            }}
            placeholder="required"
            creatable
          />
          <DropdownInput
            values={items}
            value={row.replacement || ''}
            setValue={(value: string) => {
              row.replacement = value;
              update();
            }}
            placeholder="replacement"
            creatable
          />
          <EditableInput
            value={String(row.replacementAmount || 1)}
            setValue={(value) => {
              row.replacementAmount = Number(value || 1);
              update();
            }}
            placeholder="x"
            minLength={2}
            number
          />
        </>
      );
    }

    if (row.type === 'tickConsumer') {
      return (
        <>
          <span>ticks</span>
          <EditableInput
            value={String(row.ticks || 1)}
            setValue={(value) => {
              row.ticks = Number(value || 1);
              update();
            }}
            minLength={3}
            number
          />
          <span>offset</span>
          <EditableInput
            value={String(row.offset || 0)}
            setValue={(value) => {
              row.offset = Number(value || 0);
              update();
            }}
            minLength={3}
            number
          />
        </>
      );
    }

    return undefined;
  };

  return (
    <div style={{ color: 'black', minWidth: '320px', maxWidth: '600px' }}>
      {builder.rows.map((row, index) => (
        <div
          key={`builder-row-${index}`}
          style={{
            borderTop: '1px solid rgba(0,0,0,0.2)',
            paddingTop: '4px',
            marginBottom: '6px',
          }}
        >
          <div style={{ ...rowStyle, flexWrap: 'wrap' }}>
            <C.Plus
              data-no-drag
              title="Insert step after"
              style={rowControlStyle}
              onClick={() => {
                builder.rows.splice(
                  index + 1,
                  0,
                  new ActionBuilderRow({ type: 'track' }),
                );
                update();
              }}
            >
              +
            </C.Plus>
            <C.DeleteRow
              data-no-drag
              title="Remove step"
              style={rowControlStyle}
              onClick={() => {
                builder.rows.splice(index, 1);
                if (builder.rows.length === 0) {
                  builder.rows.push(new ActionBuilderRow({ type: 'track' }));
                }
                update();
              }}
            >
              -
            </C.DeleteRow>
            <DropdownInput
              values={rowTypeOptions}
              value={row.type || ''}
              setValue={(value: ActionBuilderRowType) => {
                row.type = value;
                update();
              }}
              placeholder="option"
              minLength={12}
            />
            {renderTypeFields(row)}
            {(row.type === 'initCheck' || row.type === 'validCheck') && (
              <ConditionBlock
                option={row.conditions}
                remove={undefined}
                allowActionable={true}
              />
            )}
            {(row.type === 'startAction' ||
              row.type === 'finishAction' ||
              row.type === 'cancelAction' ||
              row.type === 'tickConsumer') && (
              <ActionBlock option={row.actions} remove={undefined} />
            )}
          </div>
        </div>
      ))}

      <div style={{ ...rowStyle, ...footerStyle }}>
        <span>start</span>
        <EditableInput
          value={String(builder.start || 0)}
          setValue={(value) => {
            builder.start = Number(value || 0);
            update();
          }}
          placeholder="0"
          minLength={3}
          number
        />
      </div>
    </div>
  );
};

export class ActionBuilderNodeWidget extends BaseNodeWidget<ActionBuilderNodeProps> {
  render() {
    return super.construct(
      <ActionBuilderBlock
        node={this.props.node}
        repaint={() => this.props.engine.repaintCanvas()}
      />,
    );
  }

  // The optional outputs the plugin follows by label: "finished" once the action is done, "cancelled" when it
  // is cancelled. The first output (followed as the action starts) is always there.
  toggleOutPort(label: string) {
    const node = this.props.node;
    const existing = node
      .getOutPorts()
      .find((port, index) => index > 0 && port.getOptions().label === label);
    if (existing) {
      Object.values(existing.getLinks()).forEach((link) => link.remove());
      node.removePort(existing);
    } else {
      node.addOutPort(label, node.getOutPorts().length);
    }
    this.props.engine.repaintCanvas();
    this.forceUpdate();
  }

  renderHeader(): JSX.Element {
    const has = (label: string) =>
      this.props.node
        .getOutPorts()
        .some((port, index) => index > 0 && port.getOptions().label === label);
    const toggle = (label: string, what: string) => (
      <span
        data-no-drag
        title={
          has(label)
            ? `Remove the "${label}" output`
            : `Add a "${label}" output, followed ${what}`
        }
        style={{
          cursor: 'pointer',
          marginLeft: '4px',
          padding: '0 3px',
          borderRadius: '3px',
          whiteSpace: 'nowrap',
          color: has(label) ? 'white' : '#02ff02',
          background: has(label) ? 'rgba(0, 0, 0, 0.35)' : 'transparent',
        }}
        onClick={() => this.toggleOutPort(label)}
      >
        {has(label) ? '⚊' : '✚'} {label}
      </span>
    );
    return (
      <>
        {super.renderHeader()}
        {toggle('finished', 'once the action is done')}
        {toggle('cancelled', 'when the action is cancelled')}
      </>
    );
  }
}
