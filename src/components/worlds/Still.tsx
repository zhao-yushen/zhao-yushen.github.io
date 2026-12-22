import { useEffect, useState } from 'react';
import type { Scene } from './stage';
import { STAND_IN } from './standIns';

// What a station shows until its moving scene has arrived: a small picture at once, then a light copy of its photograph,
// both framed exactly as the stage frames it. Without WebGL (`full`) the photograph itself follows and stays.
/** A picture that appears once it is complete, instead of line by line. The one that comes with the page is simply there. */
function Photo({ src, at, wait }: { src: string; at: React.CSSProperties; wait: boolean }) {
  const [here, setHere] = useState(!wait);
  return <img fetchPriority="high" ref={(el) => { if (el?.complete && el.naturalWidth) setHere(true); }} onLoad={() => setHere(true)} src={src} alt="" className="still-photo" style={{ ...at, opacity: here ? 1 : 0 }} />;
}

export const liteOf = (id: string) => `/media/scene/${id}-lite.webp`;

export function Still({ scene, on, late, full }: { scene: Scene; on: boolean; late: boolean; full: boolean }) {
  const [gone, setGone] = useState(!on);
  useEffect(() => {
    if (on) return setGone(false);
    const id = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(id);
  }, [on]);
  if (gone && !on) return null;
  const study = scene.id === 'studio';
  const at = { '--fx': scene.focus[0], '--fy': scene.focus[1] } as React.CSSProperties;
  return (
    <div aria-hidden="true" className={`still ${late ? 'still-late' : ''}`} style={{ opacity: on ? 1 : 0 }}>
      <div className={study ? 'still-tint' : 'still-tint still-small'} style={{ ...at, backgroundImage: `url(data:image/webp;base64,${STAND_IN[scene.id]})` }} />
      {!study && <Photo src={liteOf(scene.id)} at={at} wait />}
      {(study || full) && <Photo src={scene.day} at={at} wait={!study} />}
    </div>
  );
}
