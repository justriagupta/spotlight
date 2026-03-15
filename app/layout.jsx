import './globals.css';
import { DM_Sans } from 'next/font/google';
import { RoomProvider } from '@/context/RoomContext';

const dmSans = DM_Sans({ subsets: ['latin'] });

export const metadata = {
  title: 'SpotLight',
  description: 'Pick a movie with your friends',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={dmSans.className}>
        <RoomProvider>{children}</RoomProvider>
      </body>
    </html>
  );
}
