import { Allura, Roboto } from "next/font/google";
import SmoothWheelScroll from "@/components/common/SmoothWheelScroll";
import { AuthProvider } from "@/contexts/AuthContext";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin", "vietnamese"],
});

const allura = Allura({
  variable: "--font-allura",
  subsets: ["latin", "vietnamese"],
  weight: "400",
});

export const metadata = {
  title: "STEM Lab - Học qua thực hành",
  description: "STEM Lab frontend",
  icons: {
    icon: "/images/header/logo-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={`${roboto.variable} ${allura.variable}`}>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <AuthProvider>
          <SmoothWheelScroll />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
