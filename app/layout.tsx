import "./globals.css";

export const metadata = {
  title: "Ollama Local Chat",
  description: "Chat with any local Ollama model from a simple web UI."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
