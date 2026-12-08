"use client";

type Props = {
  shopId: string;
  channel: "call" | "whatsapp";
  href: string;
  children: React.ReactNode;
  external?: boolean;
  className?: string;
};

/**
 * Logs the shopper→merchant contact intent, then lets the browser follow the
 * tel:/WhatsApp link. keepalive keeps the log alive through the navigation.
 */
export function ContactLink({
  shopId,
  channel,
  href,
  children,
  external = false,
  className,
}: Props) {
  function logContact() {
    void fetch(`/api/shops/${shopId}/contact`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ channel }),
      keepalive: true,
    }).catch(() => undefined);
  }

  return (
    <a
      href={href}
      onClick={logContact}
      className={className}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer noopener" : undefined}
    >
      {children}
    </a>
  );
}
