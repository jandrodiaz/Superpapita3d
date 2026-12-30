/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect} from 'react';
import {PWAInstallButton} from './components/PWAInstallButton';

export default function App() {
  useEffect(() => {
    // iPhone Safari no tiene fullscreen API: al girar a horizontal, el
    // juego pide desplazar esta pagina unos pixeles para que Safari
    // minimice sus barras, como en las paginas de emulador (que son
    // desplazables). El juego va en position:fixed, asi que no se mueve.
    const hideBars = () => {
      try {
        window.scrollTo(0, 80);
      } catch {
        /* sin desplazamiento posible: el juego ya llena el 100dvh */
      }
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as {type?: string} | null;
      if (data?.type === 'papita-hide-browser-bars') hideBars();
    };
    const landscapeMq = window.matchMedia(
      '(orientation: landscape) and (pointer: coarse) and (max-height: 600px)',
    );
    const onLandscape = () => {
      if (landscapeMq.matches) setTimeout(hideBars, 80);
    };
    window.addEventListener('message', onMessage);
    landscapeMq.addEventListener?.('change', onLandscape);
    onLandscape();
    return () => {
      window.removeEventListener('message', onMessage);
      landscapeMq.removeEventListener?.('change', onLandscape);
    };
  }, []);

  return (
    <main className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#10102a]">
      <iframe
        src={`${import.meta.env.BASE_URL}super-papita-mansion-4-piso7.html`}
        title="Super Papita Mansion 4"
        className="absolute inset-0 block h-full w-full border-0 bg-[#10102a]"
        allow="autoplay; fullscreen"
        allowFullScreen
      />
      <PWAInstallButton />
    </main>
  );
}

