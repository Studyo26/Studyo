import { Inter } from 'next/font/google';
import './globals.css';

// Die Schrift wird beim Build heruntergeladen und von der eigenen Domain ausgeliefert (kein Aufruf bei Google).
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-inter', display: 'swap' });

export const metadata = {
  title: 'Studyo',
  description: 'Aus Folien wird Verstehen: Lernkarten, Szenarien und Lernplan aus deinen Vorlesungsfolien.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

const themeScript = `try{var t=localStorage.getItem('studyo-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="de" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
