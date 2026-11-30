import React from 'react';
import { DropdownInput } from './Inputs';
import { createLabels } from '../../utils/Utils';
import {
  baseSkins,
  changeBase,
  isMissingPose,
  joinSkin,
  posesFor,
  splitSkin,
} from '../../utils/Skins';

const NO_POSES_HINT =
  'This skin has no poses. Poses come from posed.json in the minescape-skins repo.';

// A skin and its pose, stored together as BASE or BASE@POSE.
export const SkinInput = (props: {
  names: string[];
  value: string;
  setValue: (value: string) => void;
}) => {
  const { names, value, setValue } = props;
  const { base, pose } = splitSkin(value);
  const skins = React.useMemo(() => createLabels(baseSkins(names)), [names]);
  const poses = React.useMemo(() => posesFor(names, base), [names, base]);
  const missing = isMissingPose(names, value);
  const noPoses = poses.length === 0 && !pose;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <div style={{ flex: 1 }}>
        <DropdownInput
          values={skins}
          value={base}
          setValue={(v) => setValue(changeBase(names, value, v))}
          placeholder="skins"
          width="100%"
          creatable
        />
      </div>
      <div
        style={{ flex: '0 0 auto' }}
        title={
          missing
            ? `${value} is not in the skin manifest`
            : noPoses
            ? NO_POSES_HINT
            : 'Pose'
        }
      >
        <DropdownInput
          values={[
            { label: 'no pose', value: '' },
            ...poses.map((p) => ({ label: p, value: p })),
          ]}
          value={pose}
          setValue={(p) => setValue(joinSkin(base, p))}
          placeholder="no pose"
          disabled={noPoses}
          right={0}
          fitMenu
        />
      </div>
      {missing && (
        <span style={{ color: '#ff4d4f', fontSize: '0.85em' }}>
          not in the skin manifest
        </span>
      )}
    </div>
  );
};
