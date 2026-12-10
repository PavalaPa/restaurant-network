
import type { Metadata } from "next";
import "./globals.css";
import { Suspense } from "react";
import Header from "./components/Header";
import HeaderView from "./components/HeaderView";
import Footer from "./components/Footer";
import { CartProvider } from "./cart-context";

export const metadata: Metadata = {
  title: "Restaurant Network",
  description: "Сеть ресторанов — меню, доставка и бронирование",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        <CartProvider>
          <Suspense fallback={<HeaderView user={undefined} />}>
            <Header />
          </Suspense>
          <main>{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
