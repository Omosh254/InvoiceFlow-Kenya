// src/app/layout.jsx
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/lib/AuthContext";
import "@/styles/globals.css";

export const metadata = {
  title: "InvoiceFlow Kenya — Smart Invoicing for Kenyan Businesses",
  description: "Create invoices, track payments, and send reminders. Built for Kenyan SMEs.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 3500,
              style: {
                fontFamily: "Outfit, sans-serif",
                fontSize: 13,
                fontWeight: 500,
                borderRadius: 10,
                border: "1px solid var(--border)",
                boxShadow: "var(--shadow-lg)",
              },
              success: { iconTheme: { primary: "var(--green)", secondary: "#fff" } },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
