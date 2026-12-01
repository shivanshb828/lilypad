import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

/**
 * Base email layout. Plain, serif heading, one column, no images. Every
 * Lilypad email uses this so the footer and legal line stay consistent.
 */
export function EmailLayout({
  preview,
  heading,
  children,
}: {
  preview: string;
  heading: string;
  children: ReactNode;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: "#FBFAF6",
          fontFamily: "Inter, -apple-system, Segoe UI, sans-serif",
          color: "#14241B",
          margin: 0,
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "40px 24px" }}>
          <Text style={{ fontFamily: "Georgia, serif", fontSize: 22, margin: "0 0 32px" }}>
            Lilypad
          </Text>
          <Heading
            as="h1"
            style={{
              fontFamily: "Georgia, serif",
              fontWeight: 400,
              fontSize: 28,
              lineHeight: 1.15,
              margin: "0 0 20px",
            }}
          >
            {heading}
          </Heading>
          <Section style={{ fontSize: 16, lineHeight: 1.55 }}>{children}</Section>
          <Section
            style={{
              borderTop: "1px solid #D5DCD1",
              marginTop: 40,
              paddingTop: 16,
              fontSize: 13,
              color: "#51604F",
            }}
          >
            <Text style={{ margin: 0 }}>
              Lilypad holds payments until move-in is confirmed. Questions:{" "}
              <Link href="mailto:support@lilypad.test" style={{ color: "#3E7B5A" }}>
                support@lilypad.test
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const emailStyles = {
  code: {
    fontFamily: "SF Mono, Menlo, monospace",
    fontSize: 32,
    letterSpacing: "0.2em",
    padding: "16px 20px",
    backgroundColor: "#DCEBDD",
    color: "#1F4D3A",
    display: "inline-block",
    borderRadius: 4,
  },
  button: {
    backgroundColor: "#1F4D3A",
    color: "#FFFFFF",
    padding: "12px 20px",
    borderRadius: 4,
    textDecoration: "none",
    display: "inline-block",
    fontSize: 15,
  },
} as const;
