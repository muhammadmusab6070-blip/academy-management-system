import type { Metadata } from "next";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-public", display: "swap" });

export const metadata: Metadata = {
    title: "Hameed Academy Portal",
    description: "School and academy management portal for admins, teachers and students",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        </body>
        </html>
    );
}