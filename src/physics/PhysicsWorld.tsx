import React from 'react';
import { Physics } from '@react-three/rapier';

interface PhysicsWorldProps {
  children: React.ReactNode;
}

export const PhysicsWorld: React.FC<PhysicsWorldProps> = ({ children }) => {
  return (
    <Physics gravity={[0, -24, 0]} timeStep={1 / 60}>
      {children}
    </Physics>
  );
};
