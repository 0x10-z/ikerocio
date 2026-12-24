import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useEffect } from "react";
import ReactGA from "react-ga4";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    ReactGA.initialize("G-5DWQZQ9EZD");

    // Nieve en diciembre, enero y febrero, según la fecha del visitante
    if (![11, 0, 1].includes(new Date().getMonth())) return;

    const snow = document.createElement("script");
    snow.src = "https://app.embed.im/snow.js";
    snow.defer = true;
    document.body.appendChild(snow);

    return () => snow.remove();
  }, []);

  return (
    <>
      <Head>
        <title>Iker Ocio | CV</title>
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/favicon/apple-touch-icon.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon/favicon-16x16.png"
        />
        <link rel="manifest" href="/favicon/site.webmanifest" />
        <meta name="msapplication-TileColor" content="#da532c" />
        <meta name="theme-color" content="#ffffff" />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
