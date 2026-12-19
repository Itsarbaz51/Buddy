import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import { Toaster } from "react-hot-toast";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Buddy",
  description: "Find companions, manage bookings and stay connected.",
  applicationName: "Buddy",
  manifest: "/manifest.json",
  metadataBase: new URL("https://buddy.axentralabs.in"),
  twitter: {
    card: "summary_large_image",
    title: "Buddy - Find Your Perfect Companion",
    description:
      "Find companions, manage bookings and stay connected with Buddy.",
    images: ["https://buddy.axentralabs.in/og-image-share.jpg?v=2"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Buddy",
  },
  icons: {
    icon: [
      { url: "/favicon_io/favicon.ico" },
      {
        url: "/favicon_io/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: "/favicon_io/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
    ],
    shortcut: "/favicon_io/favicon.ico",
    apple: [
      {
        url: "/favicon_io/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4F46E5",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta
          property="og:title"
          content="Buddy - Find Your Perfect Companion"
        />
        <meta
          property="og:description"
          content="Find companions, manage bookings and stay connected with Buddy."
        />
        <meta property="og:url" content="https://buddy.axentralabs.in/" />
        <meta property="og:site_name" content="Buddy" />
        <meta
          property="og:image"
          content="https://buddy.axentralabs.in/og-image-share.jpg?v=2"
        />
        <meta
          property="og:image:secure_url"
          content="https://buddy.axentralabs.in/og-image-share.jpg?v=2"
        />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="Buddy - Find your perfect companion"
        />
        <meta property="og:locale" content="en_US" />
        <meta property="og:type" content="website" />
      </head>

      <body className="min-h-full flex flex-col">
        {/* Meta Pixel */}
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');

              fbq('init', '1638425004273395');
              fbq('track', 'PageView');
            `,
          }}
        />

        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1638425004273395&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>

        <Providers>
          {children}

          <Toaster
            position="top-right"
            reverseOrder={false}
            gutter={10}
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: "12px",
                padding: "14px 16px",
                fontSize: "14px",
                maxWidth: "350px",
                overflowWrap: "anywhere",
              },
              error: {
                style: {
                  background: "#FEF2F2",
                  color: "#B91C1C",
                  border: "1px solid #FECACA",
                },
              },
              success: {
                style: {
                  background: "#F0FDF4",
                  color: "#15803D",
                  border: "1px solid #BBF7D0",
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
