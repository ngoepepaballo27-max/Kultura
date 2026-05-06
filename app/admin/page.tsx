import Link from "next/link";

export default function AdminPage() {
  const sections = [
    { name: "Applications", href: "/admin/applications" },
    { name: "Audit Logs", href: "/admin/audit" },
    { name: "Tickets", href: "/admin/tickets" },
    { name: "Wallets", href: "/admin/wallets" },
  ];

  return (
    <div style={{ padding: "40px" }}>
      <h1 style={{ fontSize: "28px", fontWeight: "bold" }}>
        Admin Dashboard
      </h1>

      <p style={{ marginTop: "10px", color: "#666" }}>
        Manage your platform here.
      </p>

      <div
        style={{
          marginTop: "30px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "20px",
        }}
      >
        {sections.map((section) => (
          <Link key={section.name} href={section.href}>
            <div
              style={{
                padding: "20px",
                border: "1px solid #eee",
                borderRadius: "10px",
                cursor: "pointer",
                transition: "0.2s",
              }}
            >
              <h2 style={{ fontSize: "18px" }}>{section.name}</h2>
              <p style={{ fontSize: "14px", color: "#888" }}>
                Open {section.name.toLowerCase()}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
