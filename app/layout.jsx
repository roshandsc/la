import "./globals.css";

export const metadata = {
  title: "La Capella Studios",
  description: "A Cinematic Film Production Website",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: "#0A0A0A",
          color: "white",
          margin: 0,
          padding: 0,
          fontFamily: "Inter, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
