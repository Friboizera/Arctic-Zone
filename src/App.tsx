import { useEffect, useState } from 'react';
import { GameView } from './components/GameView';
import { MainMenu } from './components/MainMenu';
import { LoadedAssets, loadAllAssets } from './game/assets';

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'playing'>('menu');
  const [assets, setAssets] = useState<LoadedAssets>({});

  useEffect(() => {
    let active = true;
    loadAllAssets((loaded) => {
      if (active) setAssets(loaded);
    }).then((all) => {
      if (active) setAssets(all);
    });
    return () => {
      active = false;
    };
  }, []);

  if (screen === 'menu') {
    return <MainMenu onStart={() => setScreen('playing')} />;
  }

  return (
    <GameView
      assets={assets}
      onReturnToMenu={() => setScreen('menu')}
    />
  );
}
