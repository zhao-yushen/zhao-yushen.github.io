import { useEffect, useState } from 'react';
import type { Scene } from './stage';

// What a station shows until its moving scene has arrived, or instead of it without WebGL: its own colours at once
// (24 × 14 pixels, blurred), then a light copy of its photograph, then the photograph, framed exactly as the stage frames it.
// The study comes with the page and has no light copy.
const TINT: Record<string, string> = {
  canyon: 'UklGRqIAAABXRUJQVlA4IJYAAADwBACdASoYAA4APt1apkyopSOiMAgBEBuJbACdMoR4PoHhqgMSJkM6Tn3iofH9S1AA/qI+ZsIUM2ew+Fy0kOlUO8DxR1dfPDvLEJQH2KaFXFhr+x6h2w5Lo7QW8fFhg84wAtlN2STaeLAcrmcPReMCZAJ/y6zfK4cwpB0q50KMv2SyOBahTh5gBXuHhRbofczIuXwAAAA=',
  dunes: 'UklGRqQAAABXRUJQVlA4IJgAAACwBACdASoYAA4APt1cp0yopSOiMAgBEBuJbACdMoMYJn/AeP8Dmmjc1q1r11IAAP7pPE6QoGj3mp9iRdIED5WxRSuZxKeWNXcaRJah6zxoJV+nMdoF3G83pRIT69G9V8GsKJVAWPJs1W3N1SYqDA8mZXBDkEfTrP/CRPNGv/wbnW/utOXFHQ4lrU5BqR4bavOODrbnwZ8AAA==',
  studio: 'UklGRowAAABXRUJQVlA4IIAAAACQBACdASoYAA4APt1cpkyopSOiMAgBEBuJQBOmUDX/wGzuWzkgAAoKxnLgEAAA/ujwQPlkIMv+DH0OzA5VZ8M5A2tIh6ehKbq7VCR0NIUF2KpGk1tbs5hSacLdbmxEaLkVtDg12hSYVSFyGmkIzs2bo7YJI+07Q28GHUtOaICwAA==',
  valley: 'UklGRrAAAABXRUJQVlA4IKQAAABwBACdASoYAA4APt1apkyopSOiMAgBEBuJYgCdIJPDBuBB1gZ/izyYxG80AAD2oggUo5DLr6ogOMqYMU+/+RSQcQb8MlCWtOvfQ+RUL46vS18TUfMNR0T/sncj4oC+W+NxfkGZg7vtgurIE4gXMZ5s0WvZxcKf6PqEKJv8iuEcanAk5fXeWHnTUxnkAO+5RirhbMyLHzuC36drY/TqPSDiAlAAAA==',
  glacier: 'UklGRqoAAABXRUJQVlA4IJ4AAACwBACdASoYAA4APt1apkyopSOiMAgBEBuJQBOmUGMEz/gPdpEGAflCgzkxVuzAAP7FRIlTdCzHhQulKlzsoL0IJ3I1+7mKLoehQtjLUAfQuhibBON/9zBMMqD2aScwwU+8ekPx97oeXVNWCicIAXG25wrXUoXta1wPzIB0lKTW0Ft1cqhy2xoGS2goyjDZhRUEh13UPtzzeoFAj7gAAA==',
  ocean: 'UklGRpoAAABXRUJQVlA4II4AAAAwBACdASoYAA4APt1gp00opaOiMAgBEBuJQBOl65A5+q7LUHOFXgRktpgA/vDMo7DVfSzrmQ/OEDaNWJTgSeEiZicJtmRBIfcKm4cNRHGgZm/ji6bRxLm2lnKOAi7AVL33fCCx6fHP99ptJ5DPb1SQTPVOP+j+jfgxkAX46pofS93iHwCGFCi56isjegAA',
};

/** A picture that appears once it is complete, instead of line by line. The one that comes with the page is simply there. */
function Photo({ src, at, wait }: { src: string; at: React.CSSProperties; wait: boolean }) {
  const [here, setHere] = useState(!wait);
  return <img ref={(el) => { if (el?.complete && el.naturalWidth) setHere(true); }} onLoad={() => setHere(true)} src={src} alt="" className="still-photo" style={{ ...at, opacity: here ? 1 : 0 }} />;
}

export function Still({ scene, on, late }: { scene: Scene; on: boolean; late: boolean }) {
  const [gone, setGone] = useState(!on);
  useEffect(() => {
    if (on) return setGone(false);
    const id = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(id);
  }, [on]);
  if (gone && !on) return null;
  const at = { '--fx': scene.focus[0], '--fy': scene.focus[1] } as React.CSSProperties;
  return (
    <div aria-hidden="true" className={`still ${late ? 'still-late' : ''}`} style={{ opacity: on ? 1 : 0 }}>
      <div className="still-tint" style={{ ...at, backgroundImage: `url(data:image/webp;base64,${TINT[scene.id]})` }} />
      {scene.id !== 'studio' && <Photo src={`/media/scene/${scene.id}-lite.webp`} at={at} wait />}
      <Photo src={scene.day} at={at} wait={scene.id !== 'studio'} />
    </div>
  );
}
