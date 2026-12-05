import type { Metadata } from "next";
import { Archivo, Bricolage_Grotesque, DM_Sans, Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dmsans", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], style: ["normal", "italic"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "GiftMatch",
  description: "Personal gift recommendations from real shops",
};

const THEMES = ["pine", "berry", "cobalt"] as const;
const DEFAULT_THEME = "pine";

/**
 * Preview helper while we choose a logo: open any page with ?theme=berry (or pine, cobalt)
 * and the choice sticks for that browser. Remove once one theme is picked.
 */
const themeScript = `try{var t=new URLSearchParams(location.search).get("theme");var ok=${JSON.stringify(THEMES)};if(ok.indexOf(t)>=0)localStorage.setItem("gm-theme",t);t=localStorage.getItem("gm-theme");if(ok.indexOf(t)>=0)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${bricolage.variable} ${dmSans.variable} ${fraunces.variable} ${manrope.variable} ${archivo.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
