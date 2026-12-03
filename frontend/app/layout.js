import { getTheme } from '../lib/api-server.js';
import '@fontsource-variable/quicksand';
import './globals.css';

export const metadata = {
  title: { default: 'Lumino | Decorative LED lights from Kerala', template: '%s | Lumino' },
  description: 'Discover Lumino’s smart decorative LED lights for festive homes in Kerala.',
  icons: { icon: '/images/logo.png' },
};

export default async function RootLayout({ children }) {
  return <html lang="en" data-theme={await getTheme().catch(() => 'normal')}><body>
    <a href="#main" className="skip-link">Skip to content</a>
    {children}
  </body></html>;
}

