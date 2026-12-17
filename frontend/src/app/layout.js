import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import { Toaster } from "react-hot-toast";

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

  metadataBase: new URL("https://buddy.axentralabs.com"),

  // openGraph: {
  //   title: "Buddy - Find Your Perfect Companion",
  //   description:
  //     "Find companions, manage bookings and stay connected with Buddy.",
  //   url: "https://buddy.axentralabs.com",
  //   siteName: "Buddy",
  //   images: [
  //     {
  //       url: "/og-image.png",
  //       width: 1200,
  //       height: 630,
  //       alt: "Buddy - Find companions and stay connected",
  //     },
  //   ],
  //   locale: "en_US",
  //   type: "website",
  // },

  twitter: {
    card: "summary_large_image",
    title: "Buddy - Find Your Perfect Companion",
    description:
      "Find companions, manage bookings and stay connected with Buddy.",
    images: ["/og-image.png"],
  },

  appleWebApp: {
    capable: true,

    statusBarStyle: "default",

    title: "Buddy",
  },

  icons: {
    icon: [
      {
        url: "/favicon_io/favicon.ico",
      },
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
      <body className="min-h-full flex flex-col">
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
