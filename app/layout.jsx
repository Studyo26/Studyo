import './globals.css';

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
    <html lang="de" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
