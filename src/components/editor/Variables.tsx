import React from 'react';
import { DialogueContext } from '../DialogueContext';
import { DropdownInput, EditableInput } from './Inputs';
import { SkinInput } from './SkinInput';
import { createLabels } from '../../utils/Utils';

export interface VariableProps {
  source?: string;
  type?: 'text' | 'number' | 'list' | 'modifier' | undefined;
  placeholder?: string;
  required?: boolean;
  optional?: boolean;
}

export const VariableEditor = (props: {
  variable: VariableProps;
  setValue: Function;
  index: number;
  args: string[];
}): JSX.Element => {
  const { sources } = React.useContext(DialogueContext);
  const { variable, setValue, index, args } = props;
  var pattern = undefined;
  switch (variable.type) {
    case 'number':
      pattern = /^[0-9]$/;
      return (
        <EditableInput
          style={{ margin: '5px 2px', alignSelf: 'flex-end' }}
          value={args[index]}
          setValue={setValue}
          minLength={2}
          placeholder={variable.placeholder}
          pattern={pattern}
          number={true}
        />
      );
    case 'modifier':
      pattern = /^[+\-0-9]$/;
      return (
        <EditableInput
          style={{ margin: '5px 2px', alignSelf: 'flex-end' }}
          value={args[index]}
          setValue={setValue}
          minLength={2}
          placeholder={variable.placeholder}
          pattern={pattern}
        />
      );
    case 'text': {
      return (
        <EditableInput
          style={{ margin: '5px 2px', alignSelf: 'flex-end' }}
          value={args[index]}
          setValue={setValue}
          minLength={2}
          placeholder={variable.placeholder}
          pattern={pattern}
        />
      );
    }
    case 'list': {
      var source = variable.source;
      var matches = /\[(.*?)\]/.exec(source);
      if (matches) {
        const number = Number(matches[1]);
        source = source.replace(matches[1], args[index + number]);
      }
      if (source === 'skins') {
        return (
          <SkinInput
            names={(sources.skins as string[]) || []}
            value={args[index] || ''}
            setValue={(v) => setValue(v)}
          />
        );
      }
      return (
        <DropdownInput
          values={createLabels(sources[source])}
          value={args[index]}
          setValue={setValue}
          placeholder={variable.placeholder}
          creatable
        />
      );
    }
    default: {
      return <div />;
    }
  }
};
