import { Inter, JetBrains_Mono } from "next/font/google";
import "../styles/globals.css";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
    display: "swap",
});

export const metadata = {
    title: "Mesh - Collaborative Code Editor",
    description: "Real-time collaborative Python code editor. Write, run, and share code instantly with your team.",
    keywords: ["code editor", "collaborative", "python", "real-time", "programming"],
    authors: [{ name: "Mesh" }],
    openGraph: {
        title: "Mesh - Collaborative Code Editor",
        description: "Real-time collaborative Python code editor",
        type: "website",
    },
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#0a0a0b",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
            <body>
                {children}
            </body>
        </html>
    );
}
