/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {PWAInstallButton} from './components/PWAInstallButton';

export default function App() {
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

