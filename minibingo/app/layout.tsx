import "./theme.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const URL = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_URL;
  const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "MiniBingo";
  const DESCRIPTION = process.env.NEXT_PUBLIC_APP_DESCRIPTION || "Multiplayer Bingo Game on Monad Testnet";
  
  // Mini App embed configuration (Frames v2)
  const miniAppEmbed = {
    version: "1",
    name: APP_NAME,
    iconUrl: process.env.NEXT_PUBLIC_APP_ICON || `${URL}/icon.png`,
    homeUrl: URL,
    imageUrl: process.env.NEXT_PUBLIC_FRAME_IMAGE || `${URL}/screenshot.png`,
    buttonTitle: "🎯 Play Bingo",
    splashImageUrl: process.env.NEXT_PUBLIC_SPLASH_IMAGE || `${URL}/splash.png`,
    splashBackgroundColor: process.env.NEXT_PUBLIC_SPLASH_BACKGROUND_COLOR || "#1a1a1a",
    webhookUrl: `${URL}/api/webhook`
  };

  return {
    title: APP_NAME,
    description: DESCRIPTION,
    openGraph: {
      title: APP_NAME,
      description: DESCRIPTION,
      images: [process.env.NEXT_PUBLIC_FRAME_IMAGE || `${URL}/screenshot.png`],
    },
    other: {
      // Mini App metadata (primary for 2025)
      "fc:miniapp": JSON.stringify(miniAppEmbed),
      // Frame metadata (backward compatibility)
      "fc:frame": JSON.stringify({
        version: "next",
        imageUrl: process.env.NEXT_PUBLIC_FRAME_IMAGE || `${URL}/screenshot.png`,
        button: {
          title: `🎯 Play ${APP_NAME}`,
          action: {
            type: "launch_frame",
            name: APP_NAME,
            url: URL,
            splashImageUrl: process.env.NEXT_PUBLIC_SPLASH_IMAGE || `${URL}/splash.png`,
            splashBackgroundColor: process.env.NEXT_PUBLIC_SPLASH_BACKGROUND_COLOR || "#1a1a1a",
          },
        },
      }),
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
