/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {PWAInstallButton} from './components/PWAInstallButton';

export default function App() {
  return (
    <main className="fixed inset-0 h-full w-full overflow-hidden bg-black">
      <iframe
        src="/assets/aistudio/index_1f088380.html"
        title="Super Papita Mansion 4"
        className="block h-full w-full border-0"
        allow="autoplay; fullscreen"
        allowFullScreen
      />
      <PWAInstallButton />
    </main>
  );
}

